import {
  FRAMEWORK_DIMENSIONS,
  FRAMEWORK_TYPES,
  ENTITY_CATEGORIES,
} from "../config/thresholds.js";
import Benchmark from "../models/Benchmark.js";

// ── GET /api/frameworks ────────────────────────────────────────────────────
// Returns all framework definitions so the frontend can dynamically
// render the right dimension sliders based on what the analyst selects.
// This is the API that makes the consulting-framework UX possible —
// the frontend never hardcodes SWOT vs PESTEL dimension lists.
export const getFrameworks = async (req, res) => {
  const frameworks = FRAMEWORK_TYPES.map((type) => ({
    type,
    dimensions: FRAMEWORK_DIMENSIONS[type],
  }));

  res.status(200).json({
    status: "success",
    data: {
      frameworks,
      categories: ENTITY_CATEGORIES,
    },
  });
};

// ── GET /api/frameworks/:type/benchmark-suggestions ──────────────────────────
// Helps consultants set realistic benchmarks by showing org-wide
// historical averages per category for a given framework.
export const getBenchmarkSuggestions = async (req, res, next) => {
  const { type } = req.params;

  if (!FRAMEWORK_TYPES.includes(type)) {
    return res.status(400).json({
      status: "fail",
      message: `Invalid framework type: ${type}`,
    });
  }

  const AssessmentNode = (await import("../models/AssessmentNode.js")).default;

  const suggestions = await AssessmentNode.aggregate([
    { $match: { orgId: req.orgId, frameworkType: type } },
    {
      $group: {
        _id:        "$category",
        avgScore:   { $avg: "$healthScore" },
        sampleSize: { $sum: 1 },
      },
    },
    { $sort: { avgScore: -1 } },
  ]);

  res.status(200).json({
    status: "success",
    data: {
      frameworkType: type,
      suggestions: suggestions.map((s) => ({
        category:   s._id,
        avgScore:   Math.round(s.avgScore),
        sampleSize: s.sampleSize,
      })),
    },
  });
};