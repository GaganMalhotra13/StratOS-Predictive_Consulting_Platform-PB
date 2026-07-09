import AuditLog from "../models/AuditLog.js";
import AssessmentNode from "../models/AssessmentNode.js";
import AssessmentHistory from "../models/AssessmentHistory.js";
import { createNotification } from "../services/notificationService.js";
import { AppError } from "../middleware/errorHandler.js";
import { AUDIT, PAGINATION } from "../config/thresholds.js";
import logger from "../config/logger.js";
import { generateAuditRecommendation } from "../services/aiAdapter.js";

// ── GET /api/audits ───────────────────────────────────────────────────────────
export const getAudits = async (req, res, next) => {
  const {
    page   = PAGINATION.DEFAULT_PAGE,
    limit  = PAGINATION.DEFAULT_LIMIT,
    status, nodeId, priority, sort = "-createdAt",
  } = req.query;

  const filter = { orgId: req.orgId };
  if (status)   filter.status      = status;
  if (nodeId)   filter.linkedNodeId = nodeId;
  if (priority) filter.priority    = priority;

  const skip = (page - 1) * Math.min(limit, PAGINATION.MAX_LIMIT);
  const lim  = Math.min(limit, PAGINATION.MAX_LIMIT);

  const [audits, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("linkedNodeId", "targetEntity healthScore isCorruptFlag category")
      .sort(sort)
      .skip(skip)
      .limit(lim)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.status(200).json({
    status: "success",
    data: {
      audits,
      total,
      page:  parseInt(page),
      pages: Math.ceil(total / lim),
    },
  });
};
export const getAuditRecommendation = async (req, res, next) => {
  const audit = await AuditLog.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!audit) return next(new AppError("Audit not found", 404));

  const node = await AssessmentNode.findOne({
    _id:   audit.linkedNodeId,
    orgId: req.orgId,
  }).lean();

  const recommendation = await generateAuditRecommendation(audit, node);

  // Cache recommendation on audit document
  if (recommendation) {
    audit.aiRecommendation = {
      text:        recommendation.recommendation || "",
      confidence:  recommendation.confidence     || 0,
      generatedAt: recommendation.generatedAt    || new Date(),
    };
    await audit.save();
  }

  res.status(200).json({
    status: "success",
    data:   { recommendation },
  });
};

// ── GET /api/audits/recovery-stats ────────────────────────────────────────────
export const getRecoveryStats = async (req, res, next) => {
  const resolved = await AuditLog.find({
    orgId:   req.orgId,
    status:  "Resolved",
    effectivenessScore: { $gt: 0 },
  })
    .populate("linkedNodeId", "targetEntity recoveryVelocity")
    .sort("-resolvedAt")
    .limit(20)
    .lean();

  const stats = resolved.map((a) => ({
    title:              a.title,
    priority:           a.priority,
    effectivenessScore: a.effectivenessScore,
    recoveryVelocity:   a.linkedNodeId?.recoveryVelocity || 0,
    entity:             a.linkedNodeId?.targetEntity,
    resolvedAt:         a.resolvedAt,
    effortHours:        a.effortHours,
    roiRecovery:        a.projectedRoiRecovery,
  }));

  res.status(200).json({
    status: "success",
    data:   { stats },
  });
};

// ── POST /api/audits ──────────────────────────────────────────────────────────
export const createAudit = async (req, res, next) => {
  const {
    linkedNodeId, title, description,
    priority, projectedRoiRecovery, effortHours, dueDate,
  } = req.body;

  // Verify node belongs to org
  const node = await AssessmentNode.findOne({
    _id:   linkedNodeId,
    orgId: req.orgId,
  });
  if (!node) {
    return next(new AppError("Assessment node not found", 404));
  }

  // Check max open audits per node
  const openCount = await AuditLog.countDocuments({
    linkedNodeId,
    orgId:  req.orgId,
    status: { $in: ["Pending", "In Progress"] },
  });
  if (openCount >= AUDIT.MAX_OPEN_PER_NODE) {
    return next(
      new AppError(
        `Maximum ${AUDIT.MAX_OPEN_PER_NODE} open audits allowed per entity`,
        400
      )
    );
  }

  const audit = await AuditLog.create({
    orgId: req.orgId,
    createdBy: req.user._id,
    linkedNodeId,
    title,
    description:          description || "",
    priority:             priority || "Medium",
    projectedRoiRecovery: projectedRoiRecovery || 0,
    effortHours:          effortHours || 0,
    dueDate:              dueDate || null,
  });

  const populated = await audit.populate(
    "linkedNodeId",
    "targetEntity healthScore isCorruptFlag category"
  );

  logger.info(`Audit created: ${title} for ${node.targetEntity}`);

  res.status(201).json({
    status: "success",
    data:   { audit: populated },
  });
};

// ── PUT /api/audits/:id ───────────────────────────────────────────────────────
export const updateAudit = async (req, res, next) => {
  const audit = await AuditLog.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!audit) return next(new AppError("Audit not found", 404));

  if (audit.status === "Resolved") {
    return next(new AppError("Cannot modify a resolved audit", 400));
  }

  const fields = [
    "title", "description", "priority",
    "status", "projectedRoiRecovery",
    "effortHours", "dueDate",
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) audit[f] = req.body[f];
  });

  await audit.save();
  logger.info(`Audit updated: ${audit.title} (${audit._id})`);

  res.status(200).json({
    status: "success",
    data:   { audit },
  });
};

// ── PUT /api/audits/:id/resolve — KEY USP ENDPOINT ───────────────────────────
export const resolveAudit = async (req, res, next) => {
  const audit = await AuditLog.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!audit) return next(new AppError("Audit not found", 404));

  if (audit.status === "Resolved") {
    return next(new AppError("Audit already resolved", 400));
  }

  const { effectivenessScore = 0 } = req.body;

  // ── 1. Resolve audit ──────────────────────────────────────────────────────
  audit.status             = "Resolved";
  audit.resolvedAt         = new Date();
  audit.resolvedBy         = req.user._id;
  audit.effectivenessScore = effectivenessScore;
  await audit.save();

  // ── 2. Update linked node ─────────────────────────────────────────────────
  const node = await AssessmentNode.findOne({
    _id:   audit.linkedNodeId,
    orgId: req.orgId,
  });

  if (node) {
    const prevScore = node.healthScore;

    // Check if any other open audits still exist
    const remainingAudits = await AuditLog.countDocuments({
      linkedNodeId: node._id,
      orgId:        req.orgId,
      status:       { $in: ["Pending", "In Progress"] },
    });

    // Only clear corrupt flag if no more open audits
    if (remainingAudits === 0) {
      node.isCorruptFlag  = false;
      node.extrapolatedLoss = 0;
    }

    // ── 3. Calculate recovery velocity ────────────────────────────────────
    const lastHistory = await AssessmentHistory.findOne({
      nodeId: node._id,
    }).sort({ recordedAt: -1 });

    if (lastHistory) {
      const delta = node.healthScore - lastHistory.healthScore;
      node.recoveryVelocity = Math.max(0, delta);
    }

    await node.save();

    // ── 4. Create Resolved notification ───────────────────────────────────
    await createNotification({
      orgId:          req.orgId,
      type:           "Resolved",
      linkedNodeId:   node._id,
      linkedAuditId:  audit._id,
      linkedNodeName: node.targetEntity,
      message:        `Audit "${audit.title}" resolved for ${node.targetEntity}. Effectiveness: ${effectivenessScore}/100. Recovery velocity: +${node.recoveryVelocity} pts.`,
      severity:       "info",
      metadata: {
        effectivenessScore,
        recoveryVelocity: node.recoveryVelocity,
        corruptFlagCleared: remainingAudits === 0,
      },
    });

    // ── 5. Auto-read old corruption alerts ────────────────────────────────
    if (remainingAudits === 0) {
      await import("../models/Notification.js").then(({ default: Notification }) =>
        Notification.updateMany(
          { linkedNodeId: node._id, type: "CorruptionDetected", isRead: false },
          { isRead: true, readAt: new Date() }
        )
      );
    }

    logger.info(
      `Audit resolved: ${audit.title} — ${
        remainingAudits === 0 ? "corrupt flag cleared" : `${remainingAudits} audits remain`
      }`
    );

    return res.status(200).json({
      status: "success",
      data: {
        audit,
        node,
        corruptFlagCleared:   remainingAudits === 0,
        remainingOpenAudits:  remainingAudits,
        recoveryVelocity:     node.recoveryVelocity,
      },
    });
  }

  res.status(200).json({
    status: "success",
    data:   { audit },
  });
};

// ── DELETE /api/audits/:id ────────────────────────────────────────────────────
export const deleteAudit = async (req, res, next) => {
  const audit = await AuditLog.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!audit) return next(new AppError("Audit not found", 404));

  if (audit.status === "Resolved") {
    return next(new AppError("Cannot delete a resolved audit", 400));
  }

  await audit.deleteOne();
  logger.info(`Audit deleted: ${audit.title} (${audit._id})`);

  res.status(200).json({
    status:  "success",
    message: "Audit deleted.",
  });
};