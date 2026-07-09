import AssessmentHistory from "../models/AssessmentHistory.js";
import Benchmark from "../models/Benchmark.js";
import { HEALTH, PREDICT, FRAMEWORK_DIMENSIONS } from "../config/thresholds.js";
import logger from "../config/logger.js";

/**
 * Validates that submitted dimensions match the expected
 * dimension keys for the chosen framework. This is the
 * consulting-domain integrity check — a SWOT assessment
 * cannot accidentally carry PESTEL dimension keys.
 */
export const validateFrameworkDimensions = (frameworkType, dimensions) => {
  const expected = FRAMEWORK_DIMENSIONS[frameworkType];
  if (!expected) {
    return { valid: false, error: `Unknown framework type: ${frameworkType}` };
  }

  if (!dimensions || dimensions.length === 0) {
    // Dimensions optional — composite score can be submitted directly
    return { valid: true };
  }

  const expectedKeys = new Set(expected.map((d) => d.key));
  const submittedKeys = new Set(dimensions.map((d) => d.key));

  const unknownKeys = [...submittedKeys].filter((k) => !expectedKeys.has(k));
  if (unknownKeys.length > 0) {
    return {
      valid: false,
      error: `Dimension keys [${unknownKeys.join(", ")}] do not belong to framework ${frameworkType}`,
    };
  }

  return { valid: true };
};

/**
 * Computes the composite health score from weighted dimensions.
 * If no dimensions submitted, falls back to the raw healthScore field.
 */
export const computeCompositeScore = (dimensions, fallbackScore) => {
  if (!dimensions || dimensions.length === 0) return fallbackScore;

  const totalWeight = dimensions.reduce((s, d) => s + d.weight, 0);
  if (totalWeight === 0) return fallbackScore;

  const weighted = dimensions.reduce(
    (s, d) => s + d.score * d.weight, 0
  );

  return Math.round(weighted / totalWeight);
};

/**
 * Core predict engine
 * Runs on every assessment create or update
 */
export const runPredictEngine = async (node) => {
  try {
    const allHistory = await AssessmentHistory.find({ nodeId: node._id }).lean();

const history = allHistory
  .sort(
    (a, b) =>
      new Date(b.recordedAt) -
      new Date(a.recordedAt)
  )
  .slice(0, PREDICT.MOVING_AVG_WINDOW);
let isCorrupt = false;
let movingAvg = node.healthScore;
let trend = "stable";
let extrapolatedLoss = 0;

if (history.length >= PREDICT.MOVING_AVG_WINDOW) {
  const recent = history.slice(0, PREDICT.MOVING_AVG_WINDOW);

  movingAvg = Math.round(
    recent.reduce((s, h) => s + h.healthScore, 0) /
      recent.length
  );

  const oldest = recent[recent.length - 1].healthScore;
  const newest = recent[0].healthScore;
  const delta = newest - oldest;

  if (delta < -5) trend = "declining";
  else if (delta > 5) trend = "improving";
  else trend = "stable";

  const isConsistentDecline = newest < oldest;
  isCorrupt =
    movingAvg < HEALTH.CORRUPT_THRESHOLD ||
    isConsistentDecline;
}

    if (node.healthScore < HEALTH.SINGLE_CRITICAL_THRESHOLD) {
      isCorrupt = true;
    }

    if (isCorrupt && node.baseValuation > 0) {
      const score = node.healthScore;
      const riskMultiplier =
        score < PREDICT.CRITICAL_SCORE_CEILING
          ? PREDICT.RISK_MULT_CRITICAL
          : score < PREDICT.CORRUPT_SCORE_CEILING
          ? PREDICT.RISK_MULT_CORRUPT
          : PREDICT.RISK_MULT_NORMAL;

      extrapolatedLoss = Math.round(
        ((100 - score) / 100) * node.baseValuation * riskMultiplier
      );
    }

    // Benchmark deviation — scoped by category AND framework
    // This is critical for consulting accuracy: a SWOT score of 60
    // for a Vendor means something different than a PESTEL score
    // of 60 for a Market. Benchmarks must match both dimensions.
    let benchmarkDeviation = 0;
    const benchmark = await Benchmark.findOne({
      orgId:         node.orgId,
      category:      node.category,
      frameworkType: node.frameworkType,
    }).lean();

    if (benchmark) {
      benchmarkDeviation = Math.round(node.healthScore - benchmark.baselineScore);
    }

    logger.info(`Predict engine ran for node ${node._id}`, {
      framework: node.frameworkType,
      isCorrupt,
      movingAvg: Math.round(movingAvg),
      trend,
      extrapolatedLoss,
      benchmarkDeviation,
    });

    return { isCorrupt, extrapolatedLoss, benchmarkDeviation, movingAvg: Math.round(movingAvg), trend };
  } catch (error) {
    logger.error(`Predict engine error for node ${node._id}: ${error.message}`);
    throw error;
  }
};

/**
 * Linear regression projection for chart forecasting
 */
export const buildProjection = async (nodeId, steps = 5) => {
  const history = await AssessmentHistory.find({ nodeId })
    .sort({ recordedAt: 1 })
    .limit(10)
    .lean();

  if (history.length < 2) return [];

  const n     = history.length;
  const xMean = (n - 1) / 2;
  const yMean = history.reduce((s, h) => s + h.healthScore, 0) / n;

  let num = 0, den = 0;
  history.forEach((h, i) => {
    num += (i - xMean) * (h.healthScore - yMean);
    den += (i - xMean) ** 2;
  });

  const slope     = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;

  return Array.from({ length: steps }, (_, i) => ({
    step:         i + 1,
    projected:    Math.max(0, Math.min(100, Math.round(intercept + slope * (n + i)))),
    isProjection: true,
  }));
};

/**
 * Cross-framework comparison helper
 * Used by entity compare mode (Phase 3) to normalise
 * scores when two entities were assessed under different frameworks
 */
export const normaliseForComparison = (node) => ({
  entity:     node.targetEntity,
  framework:  node.frameworkType,
  score:      node.healthScore,
  dimensions: (node.dimensions || []).map((d) => ({
    label: d.name,
    value: d.score,
  })),
});