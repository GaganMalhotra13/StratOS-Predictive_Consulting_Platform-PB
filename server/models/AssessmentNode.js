import mongoose from "mongoose";

const DimensionSchema = new mongoose.Schema({
  key:    { type: String, required: true, trim: true }, // e.g. "financial", "political"
  name:   { type: String, required: true, trim: true }, // display name
  score:  { type: Number, required: true, min: 0, max: 100 },
  weight: { type: Number, required: true, min: 0, max: 1 },
}, { _id: false });


const AssessmentNodeSchema = new mongoose.Schema(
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
    targetEntity: {
      type:      String,
      required:  [true, "Entity name is required"],
      trim:      true,
      maxlength: [200, "Entity name cannot exceed 200 characters"],
    },
    category: {
      type:    String,
      enum:    {
        values:  ["Vendor", "Client", "Department", "Competitor", "Infrastructure", "Other"],
        message: "{VALUE} is not a valid category",
      },
      default: "Other",
    },
    frameworkType: {
      type:    String,
      enum:    {
        values:  ["SWOT", "PESTEL", "Porter", "Custom Audit"],
        message: "{VALUE} is not a valid framework",
      },
      required: [true, "Framework type is required"],
    },
    healthScore: {
      type:     Number,
      required: [true, "Health score is required"],
      min:      [0, "Health score cannot be below 0"],
      max:      [100, "Health score cannot exceed 100"],
    },
    dimensions: {
  type:     [DimensionSchema],
  default:  [],
  validate: {
    validator: function (dims) {
      if (!dims.length) return true;
      const totalWeight = dims.reduce((s, d) => s + d.weight, 0);
      // Allow small floating point tolerance
      return Math.abs(totalWeight - 1.0) < 0.02;
    },
    message: "Dimension weights must sum to 1.0",
  },
},
    isCorruptFlag: {
      type:    Boolean,
      default: false,
      index:   true,
    },
    weaknessReasoning: {
      type:      String,
      trim:      true,
      maxlength: [2000, "Root cause cannot exceed 2000 characters"],
      default:   "",
    },
    baseValuation: {
      type:    Number,
      default: 100000,
      min:     [0, "Valuation cannot be negative"],
    },
    extrapolatedLoss: {
      type:    Number,
      default: 0,
      min:     0,
    },
    recoveryVelocity: {
      type:    Number,
      default: 0,
    },
    benchmarkDeviation: {
      type:    Number,
      default: 0,
    },
    location: {
      type:      String,
      trim:      true,
      maxlength: [100, "Location cannot exceed 100 characters"],
      default:   "",
    },
    urgencyScore: {
      type:    Number,
      default: 50,
      min:     0,
      max:     100,
    },
    impactScore: {
      type:    Number,
      default: 50,
      min:     0,
      max:     100,
    },
    // AI-ready fields for future phases
    aiInsightCache: {
      summary:     { type: String, default: "" },
      generatedAt: { type: Date,   default: null },
      model:       { type: String, default: "" },
    },
    tags: {
      type:    [String],
      default: [],
    },
    metadata: {
      type:    mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);

// Indexes for performance
AssessmentNodeSchema.index({ orgId: 1, isCorruptFlag: 1 });
AssessmentNodeSchema.index({ orgId: 1, category: 1 });
AssessmentNodeSchema.index({ orgId: 1, healthScore: 1 });
AssessmentNodeSchema.index({ orgId: 1, createdAt: -1 });

// Virtual — open audit count injected by aggregation
AssessmentNodeSchema.virtual("openAuditCount").get(function () {
  return this._openAuditCount || 0;
});

const AssessmentNode = mongoose.model("AssessmentNode", AssessmentNodeSchema);
export default AssessmentNode;