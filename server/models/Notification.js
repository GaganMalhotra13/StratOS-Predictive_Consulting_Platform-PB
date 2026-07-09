import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema(
  {
    orgId: {
      type:     String,
      required: true,
      index:    true,
    },
    type: {
      type:    String,
      enum:    {
        values:  [
          "CorruptionDetected",
          "ScoreDrop",
          "AuditOverdue",
          "Resolved",
          "AiInsightReady",
          "BenchmarkBreached",
          "SystemAlert",
        ],
        message: "{VALUE} is not a valid notification type",
      },
      required: true,
      index:    true,
    },
    linkedNodeId: {
      type:  mongoose.Schema.Types.ObjectId,
      ref:   "AssessmentNode",
      index: true,
    },
    linkedAuditId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "AuditLog",
    },
    linkedNodeName: {
      type:    String,
      default: "",
    },
    message: {
      type:     String,
      required: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },
    severity: {
      type:    String,
      enum:    ["critical", "high", "medium", "low", "info"],
      default: "info",
    },
    isRead: {
      type:    Boolean,
      default: false,
      index:   true,
    },
    readAt: {
      type:    Date,
      default: null,
    },
    metadata: {
      type:    mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

NotificationSchema.index({ orgId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ orgId: 1, type: 1 });

const Notification = mongoose.model("Notification", NotificationSchema);
export default Notification;