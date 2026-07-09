import Benchmark from "../models/Benchmark.js";
import AssessmentNode from "../models/AssessmentNode.js";
import { AppError } from "../middleware/errorHandler.js";
import { FRAMEWORK_TYPES, ENTITY_CATEGORIES } from "../config/thresholds.js";
import logger from "../config/logger.js";

// ── GET /api/benchmarks ───────────────────────────────────────────────────────
export const getBenchmarks = async (req, res, next) => {
  const benchmarks = await Benchmark.find({ orgId: req.orgId })
    .sort({ category: 1, frameworkType: 1 })
    .lean();

  // For each benchmark attach org's current average
  // so the page can show deviation in real time
  const enriched = await Promise.all(
    benchmarks.map(async (b) => {
      const nodes = await AssessmentNode.find({
        orgId:         req.orgId,
        category:      b.category,
        frameworkType: b.frameworkType,
      }, "healthScore targetEntity isCorruptFlag").lean();

      const avgScore = nodes.length > 0
        ? Math.round(
            nodes.reduce((s, n) => s + n.healthScore, 0) / nodes.length
          )
        : null;

      return {
        ...b,
        currentAvg:     avgScore,
        deviation:       avgScore !== null
          ? avgScore - b.baselineScore
          : null,
        entityCount:    nodes.length,
        corruptCount:   nodes.filter((n) => n.isCorruptFlag).length,
        entities:       nodes.map((n) => ({
          name:       n.targetEntity,
          score:      n.healthScore,
          isCorrupt:  n.isCorruptFlag,
          deviation:  n.healthScore - b.baselineScore,
        })),
      };
    })
  );

  res.status(200).json({
    status: "success",
    data:   { benchmarks: enriched },
  });
};

// ── POST /api/benchmarks ──────────────────────────────────────────────────────
export const createBenchmark = async (req, res, next) => {
  const { category, frameworkType, baselineScore, description } = req.body;

  if (!ENTITY_CATEGORIES.includes(category)) {
    return next(new AppError(`Invalid category: ${category}`, 422));
  }
  if (!FRAMEWORK_TYPES.includes(frameworkType)) {
    return next(new AppError(`Invalid framework: ${frameworkType}`, 422));
  }

  // Upsert — update if exists, create if not
  const benchmark = await Benchmark.findOneAndUpdate(
    { orgId: req.orgId, category, frameworkType },
    {
      orgId, category, frameworkType,
      baselineScore: Number(baselineScore),
      description:   description || "",
    },
    { new: true, upsert: true, runValidators: true }
  );

  logger.info(`Benchmark set: ${category} / ${frameworkType} = ${baselineScore}`);

  res.status(201).json({
    status: "success",
    data:   { benchmark },
  });
};

// ── PUT /api/benchmarks/:id ───────────────────────────────────────────────────
export const updateBenchmark = async (req, res, next) => {
  const benchmark = await Benchmark.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!benchmark) return next(new AppError("Benchmark not found", 404));

  if (req.body.baselineScore !== undefined) {
    benchmark.baselineScore = Number(req.body.baselineScore);
  }
  if (req.body.description !== undefined) {
    benchmark.description = req.body.description;
  }

  await benchmark.save();

  res.status(200).json({
    status: "success",
    data:   { benchmark },
  });
};

// ── DELETE /api/benchmarks/:id ────────────────────────────────────────────────
export const deleteBenchmark = async (req, res, next) => {
  const benchmark = await Benchmark.findOne({
    _id:   req.params.id,
    orgId: req.orgId,
  });
  if (!benchmark) return next(new AppError("Benchmark not found", 404));

  await benchmark.deleteOne();

  res.status(200).json({
    status:  "success",
    message: "Benchmark deleted",
  });
};