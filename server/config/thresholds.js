export const HEALTH = {
  CORRUPT_THRESHOLD:          40,
  WATCH_THRESHOLD:            70,
  SINGLE_CRITICAL_THRESHOLD:  25,
};

export const PREDICT = {
  MOVING_AVG_WINDOW:          3,
  RISK_MULT_CRITICAL:         2.0,
  RISK_MULT_CORRUPT:          1.5,
  RISK_MULT_NORMAL:           1.0,
  CRITICAL_SCORE_CEILING:     20,
  CORRUPT_SCORE_CEILING:      40,
};

export const AUDIT = {
  OVERDUE_DAYS:               7,
  MAX_OPEN_PER_NODE:          10,
};

export const PAGINATION = {
  DEFAULT_PAGE:                1,
  DEFAULT_LIMIT:               20,
  MAX_LIMIT:                   100,
};

export const AI = {
  MAX_CONTEXT_NODES:          10,
  MAX_HISTORY_POINTS:         30,
  INSIGHT_CACHE_MINUTES:      60,
};

// ── Framework definitions — the consulting domain logic ──────────────────────
// Each framework defines its own dimension set with default weights.
// These are templates the frontend renders dynamically based on
// the chosen frameworkType. This is what makes StratOS "framework-aware"
// rather than hardcoded to a single scoring model.
export const FRAMEWORK_DIMENSIONS = {
  SWOT: [
    { key: "financial",   name: "Financial Strength",      defaultWeight: 0.30 },
    { key: "operational",  name: "Operational Efficiency",  defaultWeight: 0.25 },
    { key: "market",       name: "Market Position",         defaultWeight: 0.25 },
    { key: "risk",         name: "Risk Exposure",           defaultWeight: 0.20 },
  ],
  PESTEL: [
    { key: "political",    name: "Political Stability",     defaultWeight: 0.20 },
    { key: "economic",     name: "Economic Environment",    defaultWeight: 0.25 },
    { key: "regulatory",   name: "Regulatory Compliance",   defaultWeight: 0.30 },
    { key: "technology",   name: "Technology Readiness",    defaultWeight: 0.15 },
    { key: "social",       name: "Social Alignment",        defaultWeight: 0.10 },
  ],
  Porter: [
    { key: "competition",  name: "Competitive Intensity",   defaultWeight: 0.30 },
    { key: "supplierPower",name: "Supplier Dependency",     defaultWeight: 0.20 },
    { key: "buyerPower",   name: "Buyer Leverage",          defaultWeight: 0.20 },
    { key: "entryBarrier", name: "Entry Barriers",          defaultWeight: 0.15 },
    { key: "substitution", name: "Substitution Risk",       defaultWeight: 0.15 },
  ],
  "Custom Audit": [
    { key: "custom1", name: "Dimension 1", defaultWeight: 0.25 },
    { key: "custom2", name: "Dimension 2", defaultWeight: 0.25 },
    { key: "custom3", name: "Dimension 3", defaultWeight: 0.25 },
    { key: "custom4", name: "Dimension 4", defaultWeight: 0.25 },
  ],
};

export const FRAMEWORK_TYPES = Object.keys(FRAMEWORK_DIMENSIONS);

export const ENTITY_CATEGORIES = [
  "Vendor", "Client", "Department",
  "Competitor", "Market", "Acquisition Target", "Other",
];