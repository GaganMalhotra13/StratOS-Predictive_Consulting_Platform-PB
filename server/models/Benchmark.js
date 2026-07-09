import mongoose from "mongoose";

const BenchmarkSchema = new mongoose.Schema(
  {
    orgId: {
      type:     String,
      required: true,
      index:    true,
    },
    category: {
      type:     String,
      required: [true, "Category is required"],
      trim:     true,
    },
    frameworkType: {
      type:    String,
      enum:    ["SWOT", "PESTEL", "Porter", "Custom Audit"],
      required: [true, "Framework type is required"],
    },
    baselineScore: {
      type:     Number,
      required: [true, "Baseline score is required"],
      min:      0,
      max:      100,
    },
    description: {
      type:      String,
      trim:      true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default:   "",
    },
    sampleSize: {
      type:    Number,
      default: 0,
      min:     0,
    },
    // AI-ready: store AI-generated benchmark explanations
    aiContext: {
      type:    String,
      default: "",
    },
  },
  { timestamps: true }
);

BenchmarkSchema.index({ orgId: 1, category: 1, frameworkType: 1 }, { unique: true });

const Benchmark = mongoose.model("Benchmark", BenchmarkSchema);
export default Benchmark;