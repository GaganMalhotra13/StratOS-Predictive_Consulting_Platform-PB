import AssessmentNode from "../models/AssessmentNode.js";
import AssessmentHistory from "../models/AssessmentHistory.js";
import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import { createNotification } from "../services/notificationService.js";
import { generateAssessmentInsight } from "../services/aiAdapter.js";
import { AppError } from "../middleware/errorHandler.js";
import { PAGINATION } from "../config/thresholds.js";
import logger from "../config/logger.js";
import {
  runPredictEngine,
  buildProjection,
  validateFrameworkDimensions,
  computeCompositeScore,
} from "../services/predictEngine.js";
// ── GET /api/assessments ──────────────────────────────────────────────────────
export const getAssessments = async (req, res, next) => {
  const {
    page     = PAGINATION.DEFAULT_PAGE,
    limit    = PAGINATION.DEFAULT_LIMIT,
    sort     = "-createdAt",
    category,
    framework,
    corrupt,
    search,
  } = req.query;

  const match = { orgId: req.orgId };
  if (category)            match.category      = category;
  if (framework)           match.frameworkType  = framework;
  if (corrupt === "true")  match.isCorruptFlag  = true;
  if (corrupt === "false") match.isCorruptFlag  = false;
  if (search) {
    match.targetEntity = { $regex: search, $options: "i" };
  }

  const skip = (Number(page) - 1) *
    Math.min(Number(limit), PAGINATION.MAX_LIMIT);
  const lim  = Math.min(Number(limit), PAGINATION.MAX_LIMIT);

  // Single aggregation pipeline — replaces N+1 Promise.all loop
  // $lookup joins open audit counts in one DB hit regardless of
  // how many nodes exist — O(1) queries vs O(N) before
  const [result] = await AssessmentNode.aggregate([
    { $match: match },

    // JOIN open audit count per node
    {
      $lookup: {
        from:     "auditlogs",
        let:      { nodeId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$linkedNodeId", "$$nodeId"] },
              status: { $in: ["Pending", "In Progress"] },
            },
          },
          { $count: "count" },
        ],
        as: "openAudits",
      },
    },

    // Flatten open audit count
    {
      $addFields: {
        openAuditCount: {
          $ifNull: [
            { $arrayElemAt: ["$openAudits.count", 0] },
            0,
          ],
        },
      },
    },

    // Remove raw lookup array
    { $unset: "openAudits" },

    // Sort
    {
      $sort: sort.startsWith("-")
        ? { [sort.slice(1)]: -1 }
        : { [sort]: 1 },
    },

    // Paginate + count in one pass
    {
      $facet: {
        data: [
          { $skip: skip },
          { $limit: lim },
        ],
        total: [
          { $count: "count" },
        ],
      },
    },
  ]);

  const nodes = result?.data  || [];
  const total = result?.total?.[0]?.count || 0;

  res.status(200).json({
    status: "success",
    data: {
      nodes,
      total,
      page:  Number(page),
      limit: lim,
      pages: Math.ceil(total / lim),
    },
  });
};

// ── GET /api/assessments/corrupt ──────────────────────────────────────────────
export const getCorruptNodes = async (req, res, next) => {
  const nodes = await AssessmentNode.find({
    orgId:         req.orgId,
    isCorruptFlag: true,
  })
    .sort({ healthScore: 1 })
    .lean();

  res.status(200).json({ status: "success", data: { nodes } });
};

// ── GET /api/assessments/risk-matrix ─────────────────────────────────────────
export const getRiskMatrixData = async (req, res, next) => {
  const nodes = await AssessmentNode.find(
    { orgId: req.orgId },
    "targetEntity category frameworkType healthScore urgencyScore impactScore extrapolatedLoss isCorruptFlag baseValuation"
  ).lean();

  res.status(200).json({ status: "success", data: { nodes } });
};

// ── GET /api/assessments/compare ──────────────────────────────────────────────
export const compareAssessments = async (req, res, next) => {
  const { a, b } = req.query;
  if (!a || !b) {
    return next(new AppError("Provide both a and b node IDs", 400));
  }

  const [nodeA, nodeB, historyA, historyB] = await Promise.all([
    AssessmentNode.findOne({ _id: a, orgId: req.orgId }).lean(),
    AssessmentNode.findOne({ _id: b, orgId: req.orgId }).lean(),
    AssessmentHistory.find({ nodeId: a }).sort({ recordedAt: 1 }).lean(),
    AssessmentHistory.find({ nodeId: b }).sort({ recordedAt: 1 }).lean(),
  ]);

  if (!nodeA || !nodeB) {
    return next(new AppError("One or both nodes not found", 404));
  }

  res.status(200).json({
    status: "success",
    data:   { nodeA, nodeB, historyA, historyB },
  });
};

// ── GET /api/assessments/:id ──────────────────────────────────────────────────
export const getAssessmentById = async (req, res, next) => {
  const node = await AssessmentNode.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  }).lean();

  if (!node) return next(new AppError("Assessment node not found", 404));

  // Attach open audits
  const audits = await AuditLog.find({
    linkedNodeId: node._id,
    orgId:        req.orgId,
  }).lean();

  const projection = await buildProjection(node._id);

  res.status(200).json({
    status: "success",
    data:   { node, audits, projection },
  });
};

// ── GET /api/assessments/:id/history ─────────────────────────────────────────
export const getAssessmentHistory = async (req, res, next) => {
  const node = await AssessmentNode.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!node) return next(new AppError("Assessment node not found", 404));

  const history = await AssessmentHistory.find({ nodeId: req.params.id })
    .sort({ recordedAt: 1 })
    .lean();

  const projection = await buildProjection(req.params.id);

  res.status(200).json({
    status: "success",
    data:   { history, projection },
  });
};

// ── POST /api/assessments ─────────────────────────────────────────────────────
export const createAssessment = async (req, res, next) => {
  const {
    targetEntity, category, frameworkType,
    healthScore, dimensions, weaknessReasoning,
    baseValuation, location, urgencyScore, impactScore, tags,
  } = req.body;

  // ── Framework-domain integrity check ─────────────────────────────────────
  // This is the consulting logic safeguard: dimension keys submitted
  // must belong to the chosen framework. Prevents a SWOT assessment
  // from silently carrying PESTEL dimension data.
  const frameworkCheck = validateFrameworkDimensions(frameworkType, dimensions);
  if (!frameworkCheck.valid) {
    return next(new AppError(frameworkCheck.error, 422));
  }

  // ── Composite score computation ──────────────────────────────────────────
  // If dimensions are submitted, the composite score is derived from
  // them rather than trusting the raw healthScore field directly.
  // This prevents score manipulation that doesn't match the dimension data.
  const finalHealthScore = dimensions && dimensions.length > 0
    ? computeCompositeScore(dimensions, healthScore)
    : healthScore;

  const node = await AssessmentNode.create({
    orgId: req.orgId,
    createdBy: req.user._id,
    targetEntity, category, frameworkType,
    healthScore: finalHealthScore,
    dimensions: dimensions || [],
    weaknessReasoning: weaknessReasoning || "",
    baseValuation:     baseValuation || 100000,
    location:          location || "",
    urgencyScore:      urgencyScore || 50,
    impactScore:       impactScore || 50,
    tags:              tags || [],
  });

  await AssessmentHistory.create({
    orgId:         req.orgId,
    nodeId:        node._id,
    healthScore:   node.healthScore,
    dimensions:    node.dimensions,
    isCorruptFlag: false,
    recordedAt:    new Date(),
    triggeredBy:   "manual",
  });

  const { isCorrupt, extrapolatedLoss, benchmarkDeviation, trend } =
    await runPredictEngine(node);

  node.isCorruptFlag      = isCorrupt;
  node.extrapolatedLoss   = extrapolatedLoss;
  node.benchmarkDeviation = benchmarkDeviation;
  await node.save();

  if (isCorrupt) {
    await createNotification({
      orgId:          req.orgId,
      type:           "CorruptionDetected",
      linkedNodeId:   node._id,
      linkedNodeName: node.targetEntity,
      message:        `${node.targetEntity} (${frameworkType}) flagged as corrupt. Health: ${node.healthScore}. Loss at risk: ₹${extrapolatedLoss.toLocaleString()}.`,
      severity:       "critical",
      metadata:       { healthScore: node.healthScore, extrapolatedLoss, trend, frameworkType },
    });
  } else if (trend === "declining" && node.healthScore < 60) {
    await createNotification({
      orgId:          req.orgId,
      type:           "ScoreDrop",
      linkedNodeId:   node._id,
      linkedNodeName: node.targetEntity,
      message:        `${node.targetEntity} shows a declining trend under ${frameworkType} assessment. Current health: ${node.healthScore}.`,
      severity:       "medium",
      metadata:       { healthScore: node.healthScore, trend, frameworkType },
    });
  }

  logger.info(`Assessment created: ${node.targetEntity} via ${frameworkType} (${node._id})`);

  res.status(201).json({
    status: "success",
    data:   { node },
  });
};

// ── PUT /api/assessments/:id ──────────────────────────────────────────────────
export const updateAssessment = async (req, res, next) => {
  const node = await AssessmentNode.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!node) return next(new AppError("Assessment node not found", 404));

  const prevScore = node.healthScore;

  const fields = [
    "targetEntity", "category", "frameworkType",
    "healthScore", "dimensions", "weaknessReasoning",
    "baseValuation", "urgencyScore", "impactScore",
    "location", "tags",
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) node[field] = req.body[field];
  });

  // Save history snapshot on health score change
  if (req.body.healthScore !== undefined && req.body.healthScore !== prevScore) {
    await AssessmentHistory.create({
      orgId:         req.orgId,
      nodeId:        node._id,
      healthScore:   node.healthScore,
      dimensions:    node.dimensions,
      isCorruptFlag: node.isCorruptFlag,
      recordedAt:    new Date(),
      triggeredBy:   "manual",
    });

    // Re-run predict engine
    const { isCorrupt, extrapolatedLoss, benchmarkDeviation, trend } =
      await runPredictEngine(node);

    node.isCorruptFlag      = isCorrupt;
    node.extrapolatedLoss   = extrapolatedLoss;
    node.benchmarkDeviation = benchmarkDeviation;

    // Notify if newly corrupt
    if (isCorrupt && !node.isCorruptFlag) {
      const existingAlert = await Notification.findOne({
        linkedNodeId: node._id,
        type:         "CorruptionDetected",
        isRead:       false,
      });
      if (!existingAlert) {
        await createNotification({
          orgId:          req.orgId,
          type:           "CorruptionDetected",
          linkedNodeId:   node._id,
          linkedNodeName: node.targetEntity,
          message:        `${node.targetEntity} flagged corrupt after reassessment. Health: ${node.healthScore}.`,
          severity:       "critical",
          metadata:       { healthScore: node.healthScore, trend },
        });
      }
    }
  }

  await node.save();
  logger.info(`Assessment updated: ${node.targetEntity} (${node._id})`);

  res.status(200).json({
    status: "success",
    data:   { node },
  });
};

// ── DELETE /api/assessments/:id ───────────────────────────────────────────────
export const deleteAssessment = async (req, res, next) => {
  const node = await AssessmentNode.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!node) return next(new AppError("Assessment node not found", 404));

  // Cascade delete
  await Promise.all([
    AssessmentHistory.deleteMany({ nodeId: node._id }),
    AuditLog.deleteMany({ linkedNodeId: node._id, orgId: req.orgId }),
    Notification.deleteMany({ linkedNodeId: node._id, orgId: req.orgId }),
  ]);

  await node.deleteOne();
  logger.info(`Assessment deleted: ${node.targetEntity} (${node._id})`);

  res.status(200).json({
    status:  "success",
    message: "Assessment node and all related data deleted.",
  });
};

// ── GET /api/assessments/:id/insight (AI-ready) ───────────────────────────────
export const getAssessmentInsight = async (req, res, next) => {
  const node = await AssessmentNode.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!node) return next(new AppError("Assessment node not found", 404));

  const history = await AssessmentHistory.find({ nodeId: node._id })
    .sort({ recordedAt: -1 })
    .limit(AI.MAX_HISTORY_POINTS)
    .lean();

  const insight = await generateAssessmentInsight(node, history);

  // Cache on node document if it is a fresh response
  if (insight && !insight.cached) {
    node.aiInsightCache = {
      summary:     insight.summary     || "",
      generatedAt: insight.generatedAt || new Date(),
      model:       insight.model       || "",
    };
    await node.save();
  }

  res.status(200).json({
    status: "success",
    data:   {
      insight,
      cached: insight.cached || false,
    },
  });
};