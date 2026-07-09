import mongoose from "mongoose";
import dotenv from "dotenv";
import AssessmentNode    from "../models/AssessmentNode.js";
import AssessmentHistory from "../models/AssessmentHistory.js";
import AuditLog          from "../models/AuditLog.js";
import Benchmark         from "../models/Benchmark.js";
import Notification      from "../models/Notification.js";
import User              from "../models/User.js";

dotenv.config();

const ORG_ID = "org_default";

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URL);
  console.log("Connected to MongoDB — clearing old data...");

  await Promise.all([
    AssessmentNode.deleteMany(),
    AssessmentHistory.deleteMany(),
    AuditLog.deleteMany(),
    Benchmark.deleteMany(),
    Notification.deleteMany(),
    User.deleteMany(),
  ]);

  // ── Admin user ─────────────────────────────────────────────────────────────
  const admin = await User.create({
    name:     "StratOS Admin",
    email:    "admin@stratos.dev",
    password: "Admin@12345",
    role:     "admin",
    orgId:    ORG_ID,
  });
  console.log("Admin user → admin@stratos.dev / Admin@12345");

  // ── Benchmarks ─────────────────────────────────────────────────────────────
  await Benchmark.insertMany([
    {
      orgId:         ORG_ID,
      category:      "Vendor",
      frameworkType: "SWOT",
      baselineScore: 65,
      description:   "Sector avg for vendor SWOT assessments",
    },
    {
      orgId:         ORG_ID,
      category:      "Client",
      frameworkType: "PESTEL",
      baselineScore: 60,
      description:   "Sector avg for client PESTEL assessments",
    },
    {
      orgId:         ORG_ID,
      category:      "Department",
      frameworkType: "Custom Audit",
      baselineScore: 70,
      description:   "Internal dept benchmark",
    },
  ]);

  // ── Entity 1: Vendor Alpha — Healthy ──────────────────────────────────────
  const alpha = await AssessmentNode.create({
    orgId:         ORG_ID,
    createdBy:     admin._id,
    targetEntity:  "Vendor Alpha",
    category:      "Vendor",
    frameworkType: "SWOT",
    healthScore:   82,
    baseValuation: 500000,
    isCorruptFlag: false,
    extrapolatedLoss:   0,
    benchmarkDeviation: 17,
    location:      "Maharashtra",
    urgencyScore:  20,
    impactScore:   35,
    dimensions: [
      {key: "Financial", name: "Financial",   score: 85, weight: 0.3  },
      {key: "Operational", name: "Operational", score: 80, weight: 0.25 },
      {key: "Strategic",   name: "Strategic",   score: 78, weight: 0.25 },
      {key: "Compliance",  name: "Compliance",  score: 90, weight: 0.2  },
    ],
  });

  await AssessmentHistory.insertMany([
    {
      orgId:         ORG_ID,
      nodeId:        alpha._id,
      healthScore:   76,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 15 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        alpha._id,
      healthScore:   79,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 8 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        alpha._id,
      healthScore:   82,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(),
    },
  ]);

  // ── Entity 2: Client B — Declining ────────────────────────────────────────
  const clientB = await AssessmentNode.create({
    orgId:              ORG_ID,
    createdBy:          admin._id,
    targetEntity:       "Client B",
    category:           "Client",
    frameworkType:      "PESTEL",
    healthScore:        44,
    baseValuation:      800000,
    isCorruptFlag:      false,
    extrapolatedLoss:   0,
    benchmarkDeviation: -16,
    location:           "Karnataka",
    urgencyScore:       65,
    impactScore:        70,
    weaknessReasoning:  "Repeated delays in cloud migration. Budget overruns in Q3.",
    dimensions: [
      { key: "Financial",   name: "Financial",   score: 40, weight: 0.3  },
      { key: "Operational", name: "Operational", score: 50, weight: 0.25 },
      { key: "Strategic",   name: "Strategic",   score: 42, weight: 0.25 },
      { key: "Compliance",  name: "Compliance",  score: 44, weight: 0.2  },
    ],
  });

  await AssessmentHistory.insertMany([
    {
      orgId:         ORG_ID,
      nodeId:        clientB._id,
      healthScore:   71,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 20 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        clientB._id,
      healthScore:   58,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 10 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        clientB._id,
      healthScore:   44,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(),
    },
  ]);

  await AuditLog.create({
    orgId:                ORG_ID,
    createdBy:            admin._id,
    linkedNodeId:         clientB._id,
    title:                "Cloud migration acceleration plan",
    description:          "Expedite cloud migration to prevent further score deterioration.",
    priority:             "High",
    status:               "Pending",
    projectedRoiRecovery: 120000,
    effortHours:          40,
  });

  // ── Entity 3: Supplier C — Corrupt ────────────────────────────────────────
  const supplierC = await AssessmentNode.create({
    orgId:              ORG_ID,
    createdBy:          admin._id,
    targetEntity:       "Supplier C",
    category:           "Vendor",
    frameworkType:      "Custom Audit",
    healthScore:        28,
    baseValuation:      1200000,
    isCorruptFlag:      true,
    extrapolatedLoss:   1260000,
    benchmarkDeviation: -37,
    location:           "Tamil Nadu",
    urgencyScore:       90,
    impactScore:        92,
    weaknessReasoning:  "Systemic supply chain failures. 3 consecutive quarters of delivery shortfalls. Contractual breach risk.",
    dimensions: [
      { key: "Financial",   name: "Financial",   score: 22, weight: 0.3  },
      { key: "Operational", name: "Operational", score: 30, weight: 0.25 },
      { key: "Strategic",   name: "Strategic",   score: 28, weight: 0.25 },
      { key: "Compliance",  name: "Compliance",  score: 32, weight: 0.2  },
    ],
  });

  await AssessmentHistory.insertMany([
    {
      orgId:         ORG_ID,
      nodeId:        supplierC._id,
      healthScore:   62,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 30 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        supplierC._id,
      healthScore:   44,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 15 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        supplierC._id,
      healthScore:   28,
      isCorruptFlag: true,
      triggeredBy:   "manual",
      recordedAt:    new Date(),
    },
  ]);

  await AuditLog.insertMany([
    {
      orgId:                ORG_ID,
      createdBy:            admin._id,
      linkedNodeId:         supplierC._id,
      title:                "Emergency supply chain audit",
      description:          "Immediate review of all delivery contracts and supplier sub-tiers.",
      priority:             "Critical",
      status:               "In Progress",
      projectedRoiRecovery: 600000,
      effortHours:          80,
    },
    {
      orgId:                ORG_ID,
      createdBy:            admin._id,
      linkedNodeId:         supplierC._id,
      title:                "Contractual breach risk assessment",
      description:          "Legal review of breach exposure and penalty clauses.",
      priority:             "Critical",
      status:               "Pending",
      projectedRoiRecovery: 420000,
      effortHours:          24,
    },
  ]);

  await Notification.create({
    orgId:          ORG_ID,
    type:           "CorruptionDetected",
    linkedNodeId:   supplierC._id,
    linkedNodeName: "Supplier C",
    severity:       "critical",
    message:        "Supplier C flagged as corrupt. Health score: 28. Estimated loss: ₹12,60,000.",
  });

  // ── Entity 4: Dept D — Recovering ─────────────────────────────────────────
  const deptD = await AssessmentNode.create({
    orgId:              ORG_ID,
    createdBy:          admin._id,
    targetEntity:       "Dept D — Finance Ops",
    category:           "Department",
    frameworkType:      "Custom Audit",
    healthScore:        55,
    baseValuation:      300000,
    isCorruptFlag:      false,
    extrapolatedLoss:   0,
    recoveryVelocity:   18,
    benchmarkDeviation: -15,
    location:           "Delhi",
    urgencyScore:       35,
    impactScore:        50,
    weaknessReasoning:  "Previously failed compliance audit. Process gaps identified and resolved.",
    dimensions: [
      { key:"Financial", name: "Financial",   score: 58, weight: 0.3  },
      { key:"Operational", name: "Operational", score: 52, weight: 0.25 },
      { key:"Strategic",   name: "Strategic",   score: 55, weight: 0.25 },
      { key:"Compliance",  name: "Compliance",  score: 56, weight: 0.2  },
    ],
  });

  await AssessmentHistory.insertMany([
    {
      orgId:         ORG_ID,
      nodeId:        deptD._id,
      healthScore:   31,
      isCorruptFlag: true,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 25 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        deptD._id,
      healthScore:   37,
      isCorruptFlag: true,
      triggeredBy:   "manual",
      recordedAt:    new Date(Date.now() - 12 * 86400000),
    },
    {
      orgId:         ORG_ID,
      nodeId:        deptD._id,
      healthScore:   55,
      isCorruptFlag: false,
      triggeredBy:   "manual",
      recordedAt:    new Date(),
    },
  ]);

  const resolvedAudit = await AuditLog.create({
    orgId:                ORG_ID,
    createdBy:            admin._id,
    linkedNodeId:         deptD._id,
    title:                "Compliance gap remediation",
    description:          "Closed all 7 identified compliance gaps. New review cycle implemented.",
    priority:             "High",
    status:               "Resolved",
    projectedRoiRecovery: 90000,
    effortHours:          32,
    effectivenessScore:   78,
    resolvedAt:           new Date(Date.now() - 5 * 86400000),
    resolvedBy:           admin._id,
  });

  await Notification.create({
    orgId:          ORG_ID,
    type:           "Resolved",
    linkedNodeId:   deptD._id,
    linkedAuditId:  resolvedAudit._id,
    linkedNodeName: "Dept D — Finance Ops",
    severity:       "info",
    message:        `Audit "Compliance gap remediation" resolved. Corrupt flag cleared. Recovery velocity: +18 pts.`,
  });

  console.log("Seed complete:");
  console.log("  4 entities | 3 benchmarks | 4 audits | 12 history | 2 notifications");
  console.log("  orgId: org_default on all documents");
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});