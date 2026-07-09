import mongoose from "mongoose";

const AssessmentHistorySchema = new mongoose.Schema(
  {
    orgId: {
      type:     String,
      required: true,
      index:    true,
    },
    nodeId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "AssessmentNode",
      required: true,
      index:    true,
    },
    healthScore: {
      type:     Number,
      required: true,
      min:      0,
      max:      100,
    },
    dimensions: [{
      name:   String,
      score:  Number,
      weight: Number,
      _id:    false,
    }],
    isCorruptFlag:      { type: Boolean, default: false },
    extrapolatedLoss:   { type: Number,  default: 0 },
    benchmarkDeviation: { type: Number,  default: 0 },
    recordedAt: {
      type:      Date,
      default:   Date.now,
      immutable: true,
    },
    triggeredBy: {
      type:    String,
      enum:    ["manual", "scheduled", "ai", "system"],
      default: "manual",
    },
  },
  { timestamps: false }
);

AssessmentHistorySchema.index({ nodeId: 1, recordedAt: -1 });
AssessmentHistorySchema.index({ orgId: 1, recordedAt: -1 });

const AssessmentHistory = mongoose.model(
  "AssessmentHistory",
  AssessmentHistorySchema
);
export default AssessmentHistory;