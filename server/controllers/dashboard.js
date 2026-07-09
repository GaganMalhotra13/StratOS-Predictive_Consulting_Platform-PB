import AssessmentNode from "../models/AssessmentNode.js";
import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import AssessmentHistory from "../models/AssessmentHistory.js";
import { analyzeRiskPatterns } from "../services/aiAdapter.js";
import logger from "../config/logger.js";

// ── GET /api/dashboard/stats ──────────────────────────────────────────────────
export const getDashboardStats = async (req, res, next) => {
  const orgId = req.orgId;

  const [
    totalEntities,
    corruptNodes,
    allNodes,
    auditCounts,
    unreadNotifications,
  ] = await Promise.all([
    AssessmentNode.countDocuments({ orgId }),
    AssessmentNode.countDocuments({ orgId, isCorruptFlag: true }),
    AssessmentNode.find({ orgId }, "healthScore extrapolatedLoss isCorruptFlag").lean(),
    AuditLog.aggregate([
      { $match: { orgId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Notification.countDocuments({ orgId, isRead: false }),
  ]);

  const totalLossAtRisk = allNodes
    .filter((n) => n.isCorruptFlag)
    .reduce((s, n) => s + (n.extrapolatedLoss || 0), 0);

  const resolvedAudits = await AuditLog.find(
    { orgId, status: "Resolved" },
    "projectedRoiRecovery"
  ).lean();

  const totalRoiPotential = resolvedAudits.reduce(
    (s, a) => s + (a.projectedRoiRecovery || 0), 0
  );

  const avgHealthScore = allNodes.length > 0
    ? Math.round(
        allNodes.reduce((s, n) => s + n.healthScore, 0) / allNodes.length
      )
    : 0;

  const auditCountMap = {};
  auditCounts.forEach((a) => { auditCountMap[a._id] = a.count; });

  res.status(200).json({
    status: "success",
    data: {
      totalEntities,
      corruptNodes,
      totalLossAtRisk:   Math.round(totalLossAtRisk),
      totalRoiPotential: Math.round(totalRoiPotential),
      avgHealthScore,
      pendingAudits:     (auditCountMap["Pending"] || 0)
                         + (auditCountMap["In Progress"] || 0),
      resolvedAudits:    auditCountMap["Resolved"] || 0,
      unreadNotifications,
    },
  });
};

// ── GET /api/dashboard/activity ───────────────────────────────────────────────
export const getActivityFeed = async (req, res, next) => {
  const { limit = 20 } = req.query;
  const orgId = req.orgId;

  const notifications = await Notification.find({ orgId })
    .sort({ createdAt: -1 })
    .limit(Math.min(parseInt(limit), 50))
    .lean();

  const feed = notifications.map((n) => ({
    id:         n._id,
    type:       n.type,
    message:    n.message,
    entityName: n.linkedNodeName,
    severity:   n.severity,
    isRead:     n.isRead,
    createdAt:  n.createdAt,
  }));

  res.status(200).json({
    status: "success",
    data:   { feed },
  });
};

// ── GET /api/dashboard/health-trend ──────────────────────────────────────────
export const getHealthTrend = async (req, res, next) => {
  const { days = 30 } = req.query;
  const orgId = req.orgId;

  const since = new Date(
    Date.now() - Math.min(parseInt(days), 90) * 24 * 60 * 60 * 1000
  );

  const trend = await AssessmentHistory.aggregate([
    {
      $match: {
        orgId,
        recordedAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: {
          year:  { $year:       "$recordedAt" },
          month: { $month:      "$recordedAt" },
          day:   { $dayOfMonth: "$recordedAt" },
        },
        avgHealth:     { $avg:   "$healthScore" },
        minHealth:     { $min:   "$healthScore" },
        maxHealth:     { $max:   "$healthScore" },
        corruptCount:  { $sum:   { $cond: ["$isCorruptFlag", 1, 0] } },
        assessments:   { $sum:   1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
  ]);

  const formatted = trend.map((t) => ({
    date: `${t._id.year}-${String(t._id.month).padStart(2, "0")}-${String(t._id.day).padStart(2, "0")}`,
    avgHealth:    Math.round(t.avgHealth),
    minHealth:    Math.round(t.minHealth),
    maxHealth:    Math.round(t.maxHealth),
    corruptCount: t.corruptCount,
    assessments:  t.assessments,
  }));

  res.status(200).json({
    status: "success",
    data:   { trend: formatted },
  });
};

// ── GET /api/dashboard/breakdown ─────────────────────────────────────────────
export const getBreakdownData = async (req, res, next) => {
  const orgId = req.orgId;

  const [nodes, audits] = await Promise.all([
    AssessmentNode.find({ orgId }, "healthScore isCorruptFlag category frameworkType").lean(),
    AuditLog.find({ orgId }, "status priority").lean(),
  ]);

  const healthBands = {
    Nominal:  nodes.filter((n) => n.healthScore >= 70).length,
    Watch:    nodes.filter((n) => n.healthScore >= 40 && n.healthScore < 70).length,
    Critical: nodes.filter((n) => n.healthScore < 40).length,
  };

  const auditStatus = {
    Pending:    audits.filter((a) => a.status === "Pending").length,
    InProgress: audits.filter((a) => a.status === "In Progress").length,
    Resolved:   audits.filter((a) => a.status === "Resolved").length,
  };

  const auditPriority = {
    Critical: audits.filter((a) => a.priority === "Critical").length,
    High:     audits.filter((a) => a.priority === "High").length,
    Medium:   audits.filter((a) => a.priority === "Medium").length,
    Low:      audits.filter((a) => a.priority === "Low").length,
  };

  const categoryMap  = {};
  const frameworkMap = {};
  nodes.forEach((n) => {
    categoryMap[n.category]       = (categoryMap[n.category]       || 0) + 1;
    frameworkMap[n.frameworkType] = (frameworkMap[n.frameworkType] || 0) + 1;
  });

  res.status(200).json({
    status: "success",
    data: {
      healthBands,
      auditStatus,
      auditPriority,
      categoryMap,
      frameworkMap,
    },
  });
};

// ── GET /api/dashboard/ai-analysis (AI-ready) ────────────────────────────────
export const getAiAnalysis = async (req, res, next) => {
  const orgId = req.orgId;

  const [nodes, audits] = await Promise.all([
    AssessmentNode.find({ orgId }).lean(),
    AuditLog.find({ orgId }).lean(),
  ]);

  if (nodes.length === 0) {
    return res.status(200).json({
      status: "success",
      data: {
        analysis: {
          executiveSummary:  "No entities assessed yet. Begin by creating assessment nodes.",
          dominantPatterns:  [],
          criticalAnomalies: [],
          portfolioForecast: "Add entities to enable portfolio analysis.",
          priorityActions:   ["Create your first assessment node"],
          riskLevel:         "low",
          confidence:        0,
          model:             "none",
          provider:          "none",
          generatedAt:       new Date(),
        },
      },
    });
  }

  const analysis = await analyzeRiskPatterns(nodes, audits);

  res.status(200).json({
    status: "success",
    data:   { analysis },
  });
};