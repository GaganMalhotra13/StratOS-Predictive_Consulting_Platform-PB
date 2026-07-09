// ─────────────────────────────────────────────────────────────────────────────
// StratOS Design Tokens  —  client/src/theme/constants.js
// ─────────────────────────────────────────────────────────────────────────────

export const COLORS = {
  teal:             "#00FFD1",
  tealGlow:         "rgba(0,255,209,0.15)",
  tealDim:          "rgba(0,255,209,0.06)",
  tealBorder:       "rgba(0,255,209,0.2)",

  red:              "#FF4444",
  redGlow:          "rgba(255,68,68,0.15)",
  redDim:           "rgba(255,68,68,0.07)",
  redBorder:        "rgba(255,68,68,0.22)",

  amber:            "#FFB020",
  amberGlow:        "rgba(255,176,32,0.15)",
  amberDim:         "rgba(255,176,32,0.07)",
  amberBorder:      "rgba(255,176,32,0.22)",

  purple:           "#8B5CF6",
  purpleGlow:       "rgba(139,92,246,0.15)",
  purpleDim:        "rgba(139,92,246,0.07)",
  purpleBorder:     "rgba(139,92,246,0.22)",

  blue:             "#3B82F6",
  blueDim:          "rgba(59,130,246,0.07)",
  blueBorder:       "rgba(59,130,246,0.22)",

  bg:               "#0F1117",
  bgDeep:           "#0B0D12",
  bgCard:           "rgba(19,19,26,0.92)",
  bgCardAlt:        "rgba(16,16,22,0.88)",
  bgOverlay:        "rgba(10,10,15,0.96)",
  glassSurface:     "rgba(255,255,255,0.025)",
  glassBorder:      "rgba(255,255,255,0.06)",
  glassBorderHover: "rgba(255,255,255,0.12)",

  textPrimary:      "#EBEBEB",
  textSecondary:    "#9CA3AF",
  textDim:          "#5E6470",
  textMuted:        "#3D4048",
};

// ── Font system ───────────────────────────────────────────────────────────────
// display → Sora       — headings, KPI numbers, hero text
// sans    → Inter      — body copy, descriptions, buttons, nav
// mono    → JetBrains  — scores, timestamps, codes, status badges
export const FONTS = {
  display: "'Sora', Inter, sans-serif",
  sans:    "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
  mono:    "'JetBrains Mono', 'Fira Code', monospace",
};

export const HEALTH = {
  getColor:  (s) => s < 40 ? COLORS.red  : s < 70 ? COLORS.amber  : COLORS.teal,
  getGlow:   (s) => s < 40 ? COLORS.redGlow  : s < 70 ? COLORS.amberGlow  : COLORS.tealGlow,
  getBorder: (s) => s < 40 ? COLORS.redBorder : s < 70 ? COLORS.amberBorder : COLORS.tealBorder,
  getBg:     (s) => s < 40 ? COLORS.redDim   : s < 70 ? COLORS.amberDim   : COLORS.tealDim,
  getLabel:  (s) => s < 40 ? "CRITICAL"       : s < 70 ? "WATCH"           : "NOMINAL",
};

export const MOTION = {
  fadeUp: {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0  },
    exit:    { opacity: 0, y: -6 },
  },
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: 1    },
  },
  stagger: (i = 0) => ({
    duration: 0.32,
    delay:    i * 0.05,
    ease:     [0.25, 0.46, 0.45, 0.94],
  }),
};

export const PRIORITY_CONFIG = {
  Critical: { color: COLORS.red,    bg: COLORS.redDim,    border: COLORS.redBorder    },
  High:     { color: COLORS.amber,  bg: COLORS.amberDim,  border: COLORS.amberBorder  },
  Medium:   { color: COLORS.purple, bg: COLORS.purpleDim, border: COLORS.purpleBorder },
  Low:      { color: COLORS.teal,   bg: COLORS.tealDim,   border: COLORS.tealBorder   },
};

export const NOTIFICATION_CONFIG = {
  CorruptionDetected: { color: COLORS.red,    bg: COLORS.redDim,    border: COLORS.redBorder,    label: "CORRUPT"  },
  ScoreDrop:          { color: COLORS.amber,  bg: COLORS.amberDim,  border: COLORS.amberBorder,  label: "SCORE ↓"  },
  AuditOverdue:       { color: COLORS.purple, bg: COLORS.purpleDim, border: COLORS.purpleBorder, label: "OVERDUE"  },
  Resolved:           { color: COLORS.teal,   bg: COLORS.tealDim,   border: COLORS.tealBorder,   label: "RESOLVED" },
};

export const CATEGORY_OPTIONS  = ["Vendor", "Client", "Department", "Competitor", "Market", "Partner"];
export const FRAMEWORK_OPTIONS = ["SWOT", "PESTEL", "Porter", "Custom Audit"];
export const FRAMEWORK_COLORS  = { SWOT: COLORS.teal, PESTEL: COLORS.purple, Porter: COLORS.blue, "Custom Audit": COLORS.amber };

export const INDIAN_STATES = [
  "Maharashtra",
  "Karnataka",
  "Tamil Nadu",
  "Delhi",
  "West Bengal",
  "Gujarat",
  "Rajasthan",
  "Uttar Pradesh",
  "Madhya Pradesh",
  "Punjab",
  "Haryana",
  "Telangana",
  "Andhra Pradesh",
  "Kerala",
  "Odisha",
  "Bihar",
  "Jharkhand",
  "Assam",
  "Himachal Pradesh",
  "Uttarakhand",
  "Goa",
  "Chhattisgarh",
  "Manipur",
  "Meghalaya",
];