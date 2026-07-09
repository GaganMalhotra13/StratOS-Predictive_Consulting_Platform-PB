import mongoose from "mongoose";

const AuditLogSchema = new mongoose.Schema(
  {
    orgId: {
      type:     String,
      required: true,
      index:    true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
    linkedNodeId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "AssessmentNode",
      required: [true, "Linked node is required"],
      index:    true,
    },
    title: {
      type:      String,
      required:  [true, "Audit title is required"],
      trim:      true,
      maxlength: [300, "Title cannot exceed 300 characters"],
    },
    description: {
      type:      String,
      trim:      true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
      default:   "",
    },
    priority: {
      type:    String,
      enum:    {
        values:  ["Critical", "High", "Medium", "Low"],
        message: "{VALUE} is not a valid priority",
      },
      default: "Medium",
    },
    status: {
      type:    String,
      enum:    {
        values:  ["Pending", "In Progress", "Resolved"],
        message: "{VALUE} is not a valid status",
      },
      default: "Pending",
      index:   true,
    },
    projectedRoiRecovery: {
      type:    Number,
      default: 0,
      min:     [0, "ROI recovery cannot be negative"],
    },
    effortHours: {
      type:    Number,
      default: 0,
      min:     [0, "Effort hours cannot be negative"],
    },
    effectivenessScore: {
      type:    Number,
      default: 0,
      min:     0,
      max:     100,
    },
    resolvedAt:  { type: Date, default: null },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
    },
    dueDate:   { type: Date, default: null },
    // AI-ready fields
    aiRecommendation: {
      text:        { type: String, default: "" },
      confidence:  { type: Number, default: 0 },
      generatedAt: { type: Date,   default: null },
    },
    metadata: {
      type:    mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

AuditLogSchema.index({ orgId: 1, status: 1 });
AuditLogSchema.index({ orgId: 1, linkedNodeId: 1 });
AuditLogSchema.index({ orgId: 1, priority: 1 });
AuditLogSchema.index({ orgId: 1, createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", AuditLogSchema);
export default AuditLog;