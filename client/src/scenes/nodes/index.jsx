import React, { useState, useEffect } from "react";
import {
  Box, Grid, Typography, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,Accordion,
AccordionSummary,
AccordionDetails,
Chip,
  TextField, MenuItem, Slider, CircularProgress, Alert, Tooltip,
} from "@mui/material";
import AddIcon           from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ExpandMoreIcon    from "@mui/icons-material/ExpandMore";
import RefreshIcon       from "@mui/icons-material/Refresh";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import TuneIcon from "@mui/icons-material/Tune";
import {
  useGetAssessmentsQuery,
  useGetAssessmentHistoryQuery,
  useCreateAssessmentMutation,
  useUpdateAssessmentMutation,
  useDeleteAssessmentMutation,
} from "state/api";
import Header         from "components/Header";
import CorruptionChip from "components/CorruptionChip";
import HealthScoreBar from "components/HealthScoreBar";
import FlexBetween    from "components/FlexBetween";
import {
  COLORS, FONTS, HEALTH, MOTION,
  CATEGORY_OPTIONS, FRAMEWORK_OPTIONS, INDIAN_STATES,
} from "theme/constants";
// Main page
// ─────────────────────────────────────────────────────────────────────────────
const FRAMEWORK_DIMENSIONS = {
  SWOT: [
    { key: "financial",   name: "Financial Strength",     defaultWeight: 0.30 },
    { key: "operational", name: "Operational Efficiency",  defaultWeight: 0.25 },
    { key: "market",      name: "Market Position",         defaultWeight: 0.25 },
    { key: "risk",        name: "Risk Exposure",           defaultWeight: 0.20 },
  ],
  PESTEL: [
    { key: "political",   name: "Political Stability",     defaultWeight: 0.20 },
    { key: "economic",    name: "Economic Environment",    defaultWeight: 0.25 },
    { key: "regulatory",  name: "Regulatory Compliance",   defaultWeight: 0.30 },
    { key: "technology",  name: "Technology Readiness",    defaultWeight: 0.15 },
    { key: "social",      name: "Social Alignment",        defaultWeight: 0.10 },
  ],
  Porter: [
    { key: "competition",   name: "Competitive Intensity", defaultWeight: 0.30 },
    { key: "supplierPower", name: "Supplier Dependency",   defaultWeight: 0.20 },
    { key: "buyerPower",    name: "Buyer Leverage",        defaultWeight: 0.20 },
    { key: "entryBarrier",  name: "Entry Barriers",        defaultWeight: 0.15 },
    { key: "substitution",  name: "Substitution Risk",     defaultWeight: 0.15 },
  ],
  "Custom Audit": [
    { key: "custom1", name: "Dimension 1", defaultWeight: 0.25 },
    { key: "custom2", name: "Dimension 2", defaultWeight: 0.25 },
    { key: "custom3", name: "Dimension 3", defaultWeight: 0.25 },
    { key: "custom4", name: "Dimension 4", defaultWeight: 0.25 },
  ],
};
// Auto-derive dimension scores from health score + realistic variance
const autoDeriveScores = (healthScore, framework) => {
  const dims = FRAMEWORK_DIMENSIONS[framework] || FRAMEWORK_DIMENSIONS.SWOT;
  const variance = Math.max(8, 25 - healthScore * 0.15);
  return dims.map((dim, i) => {
    const direction = i % 2 === 0 ? 1 : -1;
    const spread    = variance * (1 - dim.defaultWeight);
    const raw       = healthScore + direction * spread * (0.5 + Math.random() * 0.5);
    return {
  key: dim.key,
  name: dim.name,
  score: Math.min(100, Math.max(0, Math.round(raw))),
  weight: dim.defaultWeight,
};
  });
};

// Compute composite from weighted dimensions
const computeComposite = (dimensions) => {
  if (!dimensions?.length) return 0;
  const totalWeight = dimensions.reduce((s, d) => s + d.weight, 0);
  const weighted    = dimensions.reduce((s, d) => s + d.score * d.weight, 0);
  return Math.round(weighted / totalWeight);
};
// ─────────────────────────────────────────────────────────────────────────────
// MiniTimeline
// history data: res.data = { history: [...], projection: [...] }
// transformResponse: (res) => res.data  → so data = { history, projection }
// ─────────────────────────────────────────────────────────────────────────────
const MiniTimeline = ({ nodeId }) => {
  const { data, isFetching } = useGetAssessmentHistoryQuery(nodeId, { skip: !nodeId });
  // data = { history: [{healthScore, recordedAt, isCorruptFlag}], projection: [] }
  const history = data?.history ?? [];

  if (isFetching) return (
    <Box display="flex" alignItems="center" gap="6px" mb="0.75rem">
      <CircularProgress size={10} sx={{ color: COLORS.teal }} />
      <Typography sx={{ fontSize: "10px", color: COLORS.textDim }}>Loading history…</Typography>
    </Box>
  );

  if (history.length === 0) return (
    <Box mb="0.75rem" p="0.5rem 0.75rem" sx={{
      borderRadius: "6px", border: `1px solid ${COLORS.glassBorder}`,
      backgroundColor: COLORS.glassSurface,
    }}>
      <Typography sx={{ fontSize: "10px", color: COLORS.textDim, lineHeight: 1.5 }}>
        No history yet. Use <strong style={{ color: COLORS.teal }}>Re-assess</strong> to add more
        data points. The predict engine activates after 3 assessments.
      </Typography>
    </Box>
  );

  const last5    = history.slice(-5);
  const maActive = history.length >= 3;
  const trend    = history.length >= 2
    ? history[history.length - 1].healthScore - history[history.length - 2].healthScore
    : 0;

  return (
    <Box mb="0.75rem">
      <FlexBetween mb="6px">
        <Typography sx={{
          fontSize: "9px", fontWeight: 700, letterSpacing: "0.1em",
          color: COLORS.textDim, fontFamily: FONTS.mono, textTransform: "uppercase",
        }}>
          Assessment history ({history.length} point{history.length !== 1 ? "s" : ""})
        </Typography>
        <Box display="flex" gap="5px" alignItems="center">
          {maActive && (
            <Box sx={{
              px: "6px", py: "2px", borderRadius: "4px",
              border: "1px solid rgba(139,92,246,0.25)",
              backgroundColor: "rgba(139,92,246,0.08)",
            }}>
              <Typography sx={{ fontSize: "8px", color: "#8B5CF6", fontFamily: FONTS.mono, fontWeight: 700 }}>
                MA ACTIVE
              </Typography>
            </Box>
          )}
          {trend !== 0 && (
            <Typography sx={{
              fontSize: "9px", fontFamily: FONTS.mono, fontWeight: 600,
              color: trend > 0 ? COLORS.teal : COLORS.red,
            }}>
              {trend > 0 ? "↑" : "↓"} {Math.abs(trend)} pts
            </Typography>
          )}
        </Box>
      </FlexBetween>

      <Box display="flex" alignItems="center" gap="4px" flexWrap="wrap">
        {last5.map((h, i) => {
          const color = HEALTH.getColor(h.healthScore);
          return (
            <Box key={i} display="flex" alignItems="center" gap="4px">
              <Tooltip
                title={`Score: ${h.healthScore} · ${new Date(h.recordedAt).toLocaleDateString("en-IN")}`}
                placement="top" arrow
              >
                <Box sx={{
                  width: 34, height: 34, borderRadius: "50%",
                  border: `2px solid ${color}44`,
                  backgroundColor: `${color}10`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "default", transition: "all 0.2s",
                  "&:hover": { border: `2px solid ${color}88`, backgroundColor: `${color}18` },
                }}>
                  <Typography sx={{ fontSize: "9px", fontWeight: 700, color, fontFamily: FONTS.mono }}>
                    {h.healthScore}
                  </Typography>
                </Box>
              </Tooltip>
              {i < last5.length - 1 && (
                <Box sx={{ width: 8, height: 1, backgroundColor: COLORS.glassBorder }} />
              )}
            </Box>
          );
        })}
        {history.length > 5 && (
          <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.mono, ml: "2px" }}>
            +{history.length - 5} more
          </Typography>
        )}
      </Box>
    </Box>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Auto-audit suggestion — fires after new assessment returns isCorruptFlag:true
// ─────────────────────────────────────────────────────────────────────────────
const AutoAuditDialog = ({ node, open, onClose, onAccept }) => {
  if (!node) return null;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: {
        backgroundColor: COLORS.bgCard,
        border: `1px solid ${COLORS.redBorder}`,
        borderRadius: "16px", backgroundImage: "none",
        boxShadow: `0 0 50px ${COLORS.redGlow}`,
      }}}>
      <DialogTitle sx={{ pb: "0.5rem" }}>
        <Box sx={{
          height: "2px",
          background: `linear-gradient(90deg, ${COLORS.red}, transparent)`,
          mb: "1rem", borderRadius: "1px", boxShadow: `0 0 8px ${COLORS.red}`,
        }} />
        <Box display="flex" alignItems="center" gap="8px" mb="4px">
          <Box sx={{
            width: 7, height: 7, borderRadius: "50%",
            backgroundColor: COLORS.red, boxShadow: `0 0 8px ${COLORS.red}`,
            animation: "ap 1.2s infinite",
            "@keyframes ap": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.25 } },
          }} />
          <Typography sx={{
            fontSize: "9px", fontWeight: 700, color: COLORS.red,
            fontFamily: FONTS.mono, letterSpacing: "0.12em", textTransform: "uppercase",
          }}>
            Corruption detected
          </Typography>
        </Box>
        <Typography sx={{ fontSize: "15px", fontWeight: 500, color: "#fff" }}>
          {node.targetEntity} has been flagged
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary, lineHeight: 1.7, mb: "1rem" }}>
          The predict engine flagged <strong style={{ color: "#fff" }}>{node.targetEntity}</strong> as
          corrupt. Health score: <strong style={{ color: COLORS.red }}>{node.healthScore}/100</strong>.
        </Typography>
        {(node.extrapolatedLoss ?? 0) > 0 && (
          <Box sx={{
            p: "0.75rem", mb: "1rem", borderRadius: "8px",
            border: `1px solid ${COLORS.redBorder}`, backgroundColor: COLORS.redDim,
          }}>
            <Typography sx={{ fontSize: "11px", color: COLORS.red, fontFamily: FONTS.mono, fontWeight: 600 }}>
              ₹{node.extrapolatedLoss.toLocaleString("en-IN")} at risk if unresolved
            </Typography>
          </Box>
        )}
        <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary }}>
          Would you like to create an audit blueprint now?
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button onClick={onClose} sx={{ color: COLORS.textSecondary, textTransform: "none", fontSize: "12px" }}>
          Later
        </Button>
        <Button onClick={() => onAccept(node)} sx={{
          background: `linear-gradient(135deg, ${COLORS.red}, #cc3333)`,
          color: "#fff", fontWeight: 700, fontSize: "12px",
          textTransform: "none", fontFamily: FONTS.mono,
          letterSpacing: "0.06em", borderRadius: "8px", px: "1.2rem",
          boxShadow: `0 0 16px ${COLORS.redGlow}`,
        }}>
          Create audit →
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Reassess modal — adds a new score snapshot to existing entity
// useUpdateAssessmentMutation: { id, ...patch }
// ─────────────────────────────────────────────────────────────────────────────
const ReassessModal = ({ node, open, onClose }) => {
  const [update, { isLoading }] = useUpdateAssessmentMutation();
  const [score,     setScore]     = useState(50);
  const [reasoning, setReasoning] = useState("");
  const [error,     setError]     = useState("");
  const [done,      setDone]      = useState(false);

  useEffect(() => {
    if (node && open) {
      setScore(node.healthScore);
      setReasoning("");
      setError("");
      setDone(false);
    }
  }, [node, open]);

  if (!node) return null;

  const needsReasoning = score < 40;
  const canSubmit = !needsReasoning || reasoning.trim().length >= 10;
  const delta      = score - node.healthScore;
  const scoreColor = HEALTH.getColor(score);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    try {
      await update({
        id:          node._id,
        healthScore: score,
        ...(needsReasoning ? { weaknessReasoning: reasoning } : {}),
      }).unwrap();
      setDone(true);
      setTimeout(onClose, 900);
    } catch (err) {
      setError(err?.data?.message || "Reassessment failed");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: {
        backgroundColor: COLORS.bgCard,
        border: `1px solid ${COLORS.glassBorder}`,
        borderRadius: "16px", backgroundImage: "none",
      }}}>
      <DialogTitle sx={{ pb: "0.5rem" }}>
        <Box sx={{
          height: "2px",
          background: `linear-gradient(90deg, ${COLORS.teal}, transparent)`,
          mb: "1rem", borderRadius: "1px", boxShadow: `0 0 8px ${COLORS.teal}`,
        }} />
        <Typography sx={{
          fontSize: "9px", fontWeight: 700, color: COLORS.teal,
          fontFamily: FONTS.mono, letterSpacing: "0.14em", textTransform: "uppercase", mb: "2px",
        }}>
          Re-assess entity
        </Typography>
        <Typography sx={{ fontSize: "15px", fontWeight: 500, color: "#fff" }}>{node.targetEntity}</Typography>
        <Typography sx={{ fontSize: "10px", color: COLORS.textSecondary, fontFamily: FONTS.mono, mt: "2px" }}>
          {node.frameworkType} · previous: {node.healthScore}
        </Typography>
      </DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: "1rem" }}>{error}</Alert>}
        {done && (
          <Box sx={{ mb: "1rem", p: "0.75rem", borderRadius: "8px", border: `1px solid ${COLORS.tealBorder}`, backgroundColor: COLORS.tealDim }}>
            <Typography sx={{ fontSize: "12px", color: COLORS.teal, fontFamily: FONTS.mono }}>
              ✓ Submitted — predict engine updating…
            </Typography>
          </Box>
        )}

        {/* Score slider */}
        <FlexBetween mb="6px">
          <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            New score
          </Typography>
          <Box display="flex" alignItems="baseline" gap="5px">
            <Typography sx={{ fontSize: "24px", fontWeight: 700, color: scoreColor, fontFamily: FONTS.mono, textShadow: `0 0 12px ${scoreColor}66`, lineHeight: 1 }}>
              {score}
            </Typography>
            <Typography sx={{ fontSize: "11px", color: COLORS.textDim, fontFamily: FONTS.mono }}>/100</Typography>
            {delta !== 0 && (
              <Typography sx={{ fontSize: "11px", fontWeight: 600, color: delta > 0 ? COLORS.teal : COLORS.red, fontFamily: FONTS.mono }}>
                ({delta > 0 ? "+" : ""}{delta})
              </Typography>
            )}
          </Box>
        </FlexBetween>
        <Slider
          value={score} onChange={(_, v) => setScore(v)}
          min={0} max={100} step={1}
          sx={{ color: scoreColor, mb: "1rem", "& .MuiSlider-thumb": { boxShadow: `0 0 0 6px ${scoreColor}22` } }}
        />

        {/* MA context */}
        <Box sx={{ p: "0.65rem 0.75rem", borderRadius: "8px", border: `1px solid ${COLORS.glassBorder}`, backgroundColor: COLORS.glassSurface, mb: "0.75rem" }}>
          <Typography sx={{ fontSize: "10px", color: COLORS.textSecondary, lineHeight: 1.55 }}>
            This adds a new history snapshot. The predict engine activates after{" "}
            <strong style={{ color: "#fff" }}>3 total assessments</strong> and calculates the
            moving average automatically.
          </Typography>
        </Box>

        {/* Root cause — conditional */}
        <AnimatePresence>
          {needsReasoning && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28 }}
              style={{ overflow: "hidden" }}
            >
              <Box sx={{ p: "0.75rem", border: `1px solid ${COLORS.redBorder}`, borderRadius: "8px", backgroundColor: COLORS.redDim, mb: "0.5rem" }}>
                <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.red, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase", mb: "0.5rem" }}>
                  ⚠ Root cause required — score below 40
                </Typography>
                <TextField
                  fullWidth multiline rows={2}
                  label="Update root cause"
                  value={reasoning}
                  onChange={e => setReasoning(e.target.value)}
                  size="small"
                  placeholder="What changed since last assessment?"
                  helperText={`${reasoning.length} / 10 minimum`}
                />
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button onClick={onClose} sx={{ color: COLORS.textSecondary, textTransform: "none", fontSize: "12px" }}>Cancel</Button>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || isLoading || done}
            sx={{
              background: canSubmit && !done ? `linear-gradient(135deg, ${COLORS.teal}, #00b894)` : "rgba(255,255,255,0.05)",
              color: canSubmit && !done ? "#0F1117" : "rgba(255,255,255,0.2)",
              fontWeight: 700, fontSize: "12px", textTransform: "none",
              fontFamily: FONTS.mono, letterSpacing: "0.06em",
              borderRadius: "8px", px: "1.2rem",
              boxShadow: canSubmit && !done ? `0 0 16px ${COLORS.tealGlow}` : "none",
              "&.Mui-disabled": { background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.2)" },
            }}
          >
            {isLoading ? <CircularProgress size={14} sx={{ color: "#0F1117" }} /> : done ? "✓ Submitted" : "Submit →"}
          </Button>
        </motion.div>
      </DialogActions>
    </Dialog>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// New Assessment modal
// createAssessment returns the new node — check node.isCorruptFlag
// ─────────────────────────────────────────────────────────────────────────────
const NewAssessmentModal = ({ open, onClose, onCorruptDetected }) => {
  const [create, { isLoading }] = useCreateAssessmentMutation();
  const [error, setError] = useState("");
  const [form, setForm]   = useState({
    targetEntity: "", category: "Vendor", frameworkType: "SWOT",
    healthScore: 65, weaknessReasoning: "",
    baseValuation: 100000, location: "",
    urgencyScore: 50, impactScore: 50,
  });
const [dimExpanded, setDimExpanded] = useState(false);
const [dimensions, setDimensions]   = useState([]);
useEffect(() => {
  if (!dimExpanded) {
    setDimensions(
      autoDeriveScores(
        form.healthScore,
        form.frameworkType
      )
    );
  }
}, [
  form.healthScore,
  form.frameworkType,
  dimExpanded,
]);
const compositeScore =
  dimExpanded &&
  dimensions.length
    ? computeComposite(dimensions)
    : form.healthScore;
  const needsReasoning = form.healthScore < 40;
  const canSubmit = form.targetEntity.trim().length > 0 &&
    (!needsReasoning || form.weaknessReasoning.trim().length >= 10);

  const reset = () => {

    setError("");

    setDimExpanded(false);

    setDimensions([]);

    setForm({

        targetEntity: "",

        category: "Vendor",

        frameworkType: "SWOT",

        healthScore: 65,

        weaknessReasoning: "",

        baseValuation: 100000,

        location: "",

        urgencyScore: 50,

        impactScore: 50,

    });

};

  const handleClose = () => { reset(); onClose(); };
useEffect(() => {
    if (open) {
        setDimExpanded(false);
        setDimensions(
            autoDeriveScores(
                form.healthScore,
                form.frameworkType
            )
        );
    }
}, [open]);
  const handleSubmit = async () => {
    if (!canSubmit) { setError("Fix the required fields above."); return; }
    const payload = {
  ...form,
  healthScore: compositeScore,
  dimensions: dimensions.map((d) => ({
    key: d.key,
    name: d.name,
    score: d.score,
    weight: d.weight,
  })),
};
    try {
      const result = await create(payload).unwrap();
      // createAssessment transformResponse is NOT set → returns full { status, data }
      // Check the actual node returned
      const node = result?.data?.node ?? result?.node ?? result;
      handleClose();
      if (node?.isCorruptFlag) onCorruptDetected(node);
    } catch (err) {
      setError(err?.data?.message || "Submission failed.");
    }
  };

  const scoreColor =     HEALTH.getColor(compositeScore);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth
      PaperProps={{ sx: {
        backgroundColor: COLORS.bgCard,
        border: `1px solid ${COLORS.glassBorder}`,
        borderRadius: "16px", backgroundImage: "none",
      }}}>
      <DialogTitle sx={{ pb: "0.25rem" }}>
        <Box sx={{
          height: "2px",
          background: `linear-gradient(90deg, ${COLORS.teal}, transparent)`,
          mb: "1rem", borderRadius: "1px", boxShadow: `0 0 8px ${COLORS.teal}`,
        }} />
        <Typography sx={{
          fontSize: "9px", fontWeight: 700, color: COLORS.teal,
          fontFamily: FONTS.mono, letterSpacing: "0.14em", textTransform: "uppercase", mb: "2px",
        }}>
          New assessment
        </Typography>
        <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary }}>
          Submit entity for APR framework evaluation
        </Typography>
      </DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: "1rem", mt: "0.5rem" }}>{error}</Alert>}

        <TextField
          fullWidth required label="Entity name" value={form.targetEntity}
          onChange={e => setForm(p => ({ ...p, targetEntity: e.target.value }))}
          margin="normal" size="small"
          placeholder="e.g. Vendor Alpha, Client B, Finance Dept"
        />

        <Box display="flex" gap="1rem">
          <TextField select fullWidth label="Category" value={form.category}
            onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
            margin="normal" size="small">
            {CATEGORY_OPTIONS.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
          </TextField>
          <TextField select fullWidth label="Framework" value={form.frameworkType}
onChange={(e) => {

setForm(prev=>({

...prev,

frameworkType:e.target.value,

}));

setDimExpanded(false);

}}            margin="normal" size="small">
            {FRAMEWORK_OPTIONS.map(f => <MenuItem key={f} value={f}>{f}</MenuItem>)}
          </TextField>
        </Box>

        {/* Health score slider */}
        <Box mt="1.2rem">
          <FlexBetween mb="4px">
            <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Health score
            </Typography>
            <Box display="flex" alignItems="baseline" gap="5px">
              <Typography sx={{ fontSize: "22px", fontWeight: 700, color: scoreColor, fontFamily: FONTS.mono, textShadow: `0 0 12px ${scoreColor}66`, lineHeight: 1 }}>
                {compositeScore}
              </Typography>
              <Typography sx={{ fontSize: "10px", color: COLORS.textDim }}>/100</Typography>
              <Typography sx={{ fontSize: "9px", fontWeight: 700, color: scoreColor, fontFamily: FONTS.mono, letterSpacing: "0.06em" }}>
{HEALTH.getLabel(compositeScore)}              </Typography>
            </Box>
          </FlexBetween>
          <Slider
            value={form.healthScore}
            onChange={(_, v) => setForm(p => ({ ...p, healthScore: v }))}
            min={0} max={100} step={1}
            sx={{ color: scoreColor, "& .MuiSlider-thumb": { boxShadow: `0 0 0 8px ${scoreColor}22` } }}
          /><Accordion
  expanded={dimExpanded}
  onChange={(_, expanded) => setDimExpanded(expanded)}
  sx={{
    mt: "0.75rem",
    backgroundColor: "rgba(255,255,255,0.02)",
    border: `1px solid ${
      dimExpanded
        ? COLORS.tealBorder
        : COLORS.glassBorder
    }`,
    borderRadius: "8px !important",
    boxShadow: "none",
    "&:before": {
      display: "none",
    },
  }}
>
  <AccordionSummary
    expandIcon={
      <TuneIcon
        sx={{
          fontSize: 16,
          color: dimExpanded
            ? COLORS.teal
            : COLORS.textDim,
        }}
      />
    }
    sx={{
      minHeight: "40px",
      "& .MuiAccordionSummary-content": {
        my: "8px",
      },
    }}
  >
    <Box
      display="flex"
      alignItems="center"
      gap="8px"
    >
      <Typography
        sx={{
          fontSize: "11px",
          color: dimExpanded
            ? COLORS.teal
            : COLORS.textSecondary,
          fontFamily: FONTS.sans,
          fontWeight: 500,
        }}
      >
        Advanced: set per-dimension scores
      </Typography>

      {!dimExpanded && (
        <Chip
          label={`${
            (
              FRAMEWORK_DIMENSIONS[
                form.frameworkType
              ] || []
            ).length
          } dimensions auto-derived`}
          size="small"
          sx={{
            height: "18px",
            fontSize: "9px",
            backgroundColor:
              COLORS.tealDim,
            color: COLORS.teal,
            border: `1px solid ${COLORS.tealBorder}`,
            fontFamily: FONTS.mono,
          }}
        />
      )}
    </Box>
  </AccordionSummary>

  <AccordionDetails
    sx={{
      pt: 0,
      pb: "1rem",
    }}
  >
    <Typography
      sx={{
        fontSize: "11px",
        color: COLORS.textSecondary,
        mb: "1rem",
        lineHeight: 1.6,
      }}
    >
      Scores are auto-derived from your
      health score. Adjust individually
      if you have specific data.
    </Typography>

    {dimensions.map((dim, i) => (
      <Box key={i} mb="0.9rem">
        <FlexBetween mb="3px">
          <Box
            display="flex"
            alignItems="center"
            gap="6px"
          >
            <Typography
              sx={{
                fontSize: "12px",
                color:
                  COLORS.textSecondary,
              }}
            >
              {dim.name}
            </Typography>

            <Typography
              sx={{
                fontSize: "9px",
                color: COLORS.textDim,
                fontFamily: FONTS.mono,
              }}
            >
              {Math.round(
                dim.weight * 100
              )}
              %
            </Typography>
          </Box>

          <Typography
            sx={{
              fontSize: "14px",
              fontWeight: 700,
              color: HEALTH.getColor(
                dim.score
              ),
              fontFamily: FONTS.mono,
            }}
          >
            {dim.score}
          </Typography>
        </FlexBetween>

        <Slider
          value={dim.score}
          onChange={(_, value)=>{
if(Array.isArray(value)) return;

setDimensions(prev=>
prev.map((d,j)=>
j===i
?{...d,score:value}
:d
));
}}
          min={0}
          max={100}
          step={1}
          size="small"
          sx={{
            color: HEALTH.getColor(
              dim.score
            ),
            py: "6px",
          }}
        />
      </Box>
    ))}
  </AccordionDetails>
</Accordion>
        </Box>
        
        {/* Root cause — conditional on score < 40 */}
        <AnimatePresence>
          {needsReasoning && (
            <motion.div
              initial={{ height: 0, opacity: 0, scale: 0.98 }}
              animate={{ height: "auto", opacity: 1, scale: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{ overflow: "hidden" }}
            >
              <Box sx={{ p: "0.75rem", border: `1px solid ${COLORS.redBorder}`, borderRadius: "8px", backgroundColor: COLORS.redDim, mb: "0.5rem" }}>
                <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.red, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase", mb: "0.5rem" }}>
                  ⚠ Root cause required — score below 40
                </Typography>
                <TextField
                  fullWidth multiline rows={3}
                  label="Explain the root cause"
                  value={form.weaknessReasoning}
                  onChange={e => setForm(p => ({ ...p, weaknessReasoning: e.target.value }))}
                  size="small"
                  placeholder="Describe what is driving this health score…"
                  helperText={`${form.weaknessReasoning.length} chars — 10 minimum`}
                />
              </Box>
            </motion.div>
          )}
        </AnimatePresence>

        <Box display="flex" gap="1rem">
          <TextField
            fullWidth label="Base valuation (₹)" type="number"
            value={form.baseValuation}
            onChange={e => setForm(p => ({ ...p, baseValuation: Number(e.target.value) }))}
            margin="normal" size="small"
          />
          <TextField
            select fullWidth label="Location" value={form.location}
            onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
            margin="normal" size="small"
            helperText="Shows on Geography map"
          >
            <MenuItem value="">— None —</MenuItem>
            {INDIAN_STATES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
        </Box>

        <Box display="flex" gap="2rem" mt="0.75rem">
          {[
            { label: "Urgency", key: "urgencyScore", color: COLORS.amber  },
            { label: "Impact",  key: "impactScore",  color: COLORS.purple },
          ].map(({ label, key, color }) => (
            <Box flex={1} key={key}>
              <FlexBetween mb="3px">
                <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  {label}
                </Typography>
                <Typography sx={{ fontSize: "13px", fontWeight: 600, color, fontFamily: FONTS.mono }}>
                  {form[key]}
                </Typography>
              </FlexBetween>
              <Slider value={form[key]} onChange={(_, v) => setForm(p => ({ ...p, [key]: v }))}
                min={0} max={100} step={1} size="small" sx={{ color }} />
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button onClick={handleClose} sx={{ color: COLORS.textSecondary, textTransform: "none", fontSize: "12px" }}>Cancel</Button>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button
            onClick={handleSubmit} disabled={!canSubmit || isLoading}
            sx={{
              background: canSubmit ? `linear-gradient(135deg, ${COLORS.teal}, #00b894)` : "rgba(255,255,255,0.05)",
              color: canSubmit ? "#0F1117" : "rgba(255,255,255,0.2)",
              fontWeight: 700, fontSize: "12px", textTransform: "none",
              fontFamily: FONTS.mono, letterSpacing: "0.06em",
              borderRadius: "8px", px: "1.4rem",
              boxShadow: canSubmit ? `0 0 20px ${COLORS.tealGlow}` : "none",
              "&.Mui-disabled": { background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.2)" },
            }}
          >
            {isLoading ? <CircularProgress size={14} sx={{ color: "#0F1117" }} /> : "Submit assessment →"}
          </Button>
        </motion.div>
      </DialogActions>
    </Dialog>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Node card
// ─────────────────────────────────────────────────────────────────────────────
const NodeCard = ({ node, onDelete, onReassess, index }) => {
  const [expanded, setExpanded] = useState(false);
  const isCorrupt = node.isCorruptFlag;
  const color     = HEALTH.getColor(node.healthScore);

  return (
    <motion.div
      initial={MOTION.fadeUp.initial}
      animate={MOTION.fadeUp.animate}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={MOTION.stagger(index)}
      whileHover={{ y: -2 }}
      layout
    >
      <Box sx={{
        borderRadius: "12px",
        border: isCorrupt ? `1px solid rgba(255,68,68,0.25)` : `1px solid ${COLORS.glassBorder}`,
        backgroundColor: COLORS.bgCard,
        backdropFilter: "blur(10px)",
        overflow: "hidden",
        transition: "border-color 0.2s, box-shadow 0.2s",
        boxShadow: isCorrupt ? "0 0 20px rgba(255,68,68,0.06)" : "none",
        "&:hover": {
          borderColor: isCorrupt ? "rgba(255,68,68,0.4)" : COLORS.glassBorderHover,
          boxShadow: isCorrupt ? "0 0 30px rgba(255,68,68,0.1)" : `0 0 20px rgba(0,255,209,0.04)`,
        },
      }}>
        {/* Accent line */}
        <Box sx={{
          height: "2px",
          background: `linear-gradient(90deg, ${color}, transparent)`,
          opacity: isCorrupt ? 1 : 0.5,
        }} />

        <Box p="1.2rem">
          <FlexBetween mb="0.6rem">
            <Box>
              <Typography sx={{ fontWeight: 500, fontSize: "13px", color: COLORS.textPrimary, mb: "2px" }}>
                {node.targetEntity}
              </Typography>
              <Typography sx={{ fontSize: "10px", color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.06em" }}>
                {node.frameworkType} · {node.category}
              </Typography>
            </Box>
            <CorruptionChip isCorrupt={isCorrupt} />
          </FlexBetween>

          <HealthScoreBar score={node.healthScore} />

          {(node.extrapolatedLoss ?? 0) > 0 && (
            <Typography sx={{ fontSize: "10px", color: COLORS.red, mt: "5px", fontFamily: FONTS.mono, textShadow: "0 0 8px rgba(255,68,68,0.35)" }}>
              ₹{node.extrapolatedLoss.toLocaleString("en-IN")} extrapolated loss
            </Typography>
          )}

          {/* Actions */}
          <FlexBetween mt="0.75rem">
            <Button
              size="small"
              endIcon={<ExpandMoreIcon sx={{ fontSize: "14px", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.3s", color: COLORS.textDim }} />}
              onClick={() => setExpanded(!expanded)}
              sx={{ fontSize: "10px", color: COLORS.textDim, textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em", "&:hover": { color: COLORS.textSecondary } }}
            >
              {expanded ? "Collapse" : "Inspect"}
            </Button>
            <Box display="flex" gap="6px" alignItems="center">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  size="small"
                  startIcon={<RefreshIcon sx={{ fontSize: "12px" }} />}
                  onClick={() => onReassess(node)}
                  sx={{
                    fontSize: "9px", color: COLORS.teal, textTransform: "none",
                    fontFamily: FONTS.mono, letterSpacing: "0.06em", fontWeight: 600,
                    border: `1px solid ${COLORS.tealBorder}`, borderRadius: "6px",
                    px: "8px", py: "2px", backgroundColor: COLORS.tealDim,
                    "&:hover": { backgroundColor: "rgba(0,255,209,0.12)" },
                  }}
                >
                  Re-assess
                </Button>
              </motion.div>
              <IconButton size="small" onClick={() => onDelete(node._id)}
                sx={{ color: COLORS.textDim, "&:hover": { color: COLORS.red }, transition: "color 0.2s" }}>
                <DeleteOutlineIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Box>
          </FlexBetween>
        </Box>

        {/* Expanded */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              <Box sx={{ p: "1rem 1.2rem", borderTop: `1px solid ${COLORS.glassBorder}`, backgroundColor: COLORS.bgDeep }}>
                {/* History timeline */}
                <MiniTimeline nodeId={node._id} />

                {/* Dimension breakdown */}
{/* Dimension breakdown */}
{node.dimensions?.length > 0 ? (
  <Box mb="0.75rem">
    <Typography
      sx={{
        fontSize: "9px",
        fontWeight: 700,
        letterSpacing: "0.12em",
        color: COLORS.textDim,
        textTransform: "uppercase",
        fontFamily: FONTS.mono,
        mb: "0.5rem",
      }}
    >
      Dimension breakdown
    </Typography>

    {node.dimensions.map((d, i) => (
      <Box key={i} mb="0.45rem">
        <FlexBetween mb="2px">
          <Typography
            sx={{
              fontSize: "11px",
              color: COLORS.textSecondary,
            }}
          >
            {d.name}
            <span
              style={{
                fontSize: "9px",
                color: COLORS.textDim,
                fontFamily: FONTS.mono,
                marginLeft: "4px",
              }}
            >
              ({Math.round(d.weight * 100)}%)
            </span>
          </Typography>

          <Typography
            sx={{
              fontSize: "10px",
              fontWeight: 600,
              color: HEALTH.getColor(d.score),
              fontFamily: FONTS.mono,
            }}
          >
            {d.score}
          </Typography>
        </FlexBetween>

        <HealthScoreBar
          score={d.score}
          showLabel={false}
        />
      </Box>
    ))}
  </Box>
) : (
  <Box
    mb="0.75rem"
    sx={{
      p: "0.5rem 0.75rem",
      borderRadius: "6px",
      border: `1px solid ${COLORS.glassBorder}`,
      backgroundColor: COLORS.glassSurface,
    }}
  >
    <Typography
      sx={{
        fontSize: "10px",
        color: COLORS.textDim,
      }}
    >
      No dimension breakdown. Re-assess using the dimension accordion to add data.
    </Typography>
  </Box>
)}

{/* Root cause */}

                {/* Root cause */}
                {node.weaknessReasoning && (
                  <Box mb="0.75rem">
                    <Typography sx={{ fontSize: "9px", fontWeight: 700, letterSpacing: "0.12em", color: COLORS.textDim, textTransform: "uppercase", fontFamily: FONTS.mono, mb: "4px" }}>
                      Root cause
                    </Typography>
                    <Box sx={{ p: "0.5rem 0.75rem", borderRadius: "6px", border: `1px solid ${COLORS.redBorder}`, backgroundColor: COLORS.redDim }}>
                      <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary, lineHeight: 1.6 }}>
                        {node.weaknessReasoning}
                      </Typography>
                    </Box>
                  </Box>
                )}

                {/* Benchmark deviation */}
                {node.benchmarkDeviation !== 0 && node.benchmarkDeviation != null && (
                  <Box sx={{
                    display: "inline-flex", alignItems: "center", gap: "5px",
                    px: "8px", py: "3px", borderRadius: "4px",
                    backgroundColor: node.benchmarkDeviation > 0 ? COLORS.tealDim : COLORS.redDim,
                    border: `1px solid ${node.benchmarkDeviation > 0 ? COLORS.tealBorder : COLORS.redBorder}`,
                  }}>
                    <Typography sx={{ fontSize: "10px", fontFamily: FONTS.mono, fontWeight: 600, color: node.benchmarkDeviation > 0 ? COLORS.teal : COLORS.red }}>
                      {node.benchmarkDeviation > 0 ? "+" : ""}{node.benchmarkDeviation} pts vs sector
                    </Typography>
                  </Box>
                )}
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────

const AssessmentNodes = () => {
  const navigate       = useNavigate();
  const locationState  = useLocation().state;

  const [modalOpen,      setModalOpen]      = useState(false);
  const [reassessTarget, setReassessTarget] = useState(null);
  const [auditSuggest,   setAuditSuggest]   = useState(null);
  const [filter,         setFilter]         = useState("all");

  const { data: nodes = [], isLoading } = useGetAssessmentsQuery();
  const [deleteAssessment]              = useDeleteAssessmentMutation();

  // If navigated here with openNewAssessment flag, auto-open modal
  useEffect(() => {
    if (locationState?.openNewAssessment) setModalOpen(true);
  }, [locationState]);

  const handleDelete = async (id) => {
    if (!window.confirm("Permanently delete this node and all its history?")) return;
    await deleteAssessment(id);
  };

  const corruptCount = nodes.filter(n => n.isCorruptFlag).length;
  const watchCount   = nodes.filter(n => n.healthScore >= 40 && n.healthScore < 70).length;

  const FILTERS = [
    { key: "all",     label: `All (${nodes.length})`,     color: COLORS.teal  },
    { key: "corrupt", label: `Corrupt (${corruptCount})`, color: COLORS.red   },
    { key: "watch",   label: `Watch (${watchCount})`,     color: COLORS.amber },
  ];

  const filtered = nodes.filter(n => {
    if (filter === "corrupt") return n.isCorruptFlag;
    if (filter === "watch")   return n.healthScore >= 40 && n.healthScore < 70;
    return true;
  });

  return (
    <Box m="1.5rem 2rem">
      <FlexBetween mb="1.5rem">
        <Header title="ASSESSMENT NODES" subtitle={`${nodes.length} entities under active monitoring`} />
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button
            startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={() => setModalOpen(true)}
            sx={{
              background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color: "#0F1117", fontWeight: 700, fontSize: "12px",
              px: "1.2rem", py: "0.5rem", borderRadius: "8px",
              textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
              boxShadow: `0 0 20px ${COLORS.tealGlow}`,
              "&:hover": { boxShadow: `0 0 30px ${COLORS.tealGlow}` },
            }}
          >
            New assessment
          </Button>
        </motion.div>
      </FlexBetween>

      {/* Filter chips */}
      {nodes.length > 0 && (
        <Box display="flex" gap="0.5rem" mb="1.5rem" flexWrap="wrap">
          {FILTERS.map(({ key, label, color }) => (
            <motion.div key={key} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Box onClick={() => setFilter(key)} sx={{
                px: "12px", py: "5px", borderRadius: "8px", cursor: "pointer",
                border: `1px solid ${filter === key ? color + "55" : COLORS.glassBorder}`,
                backgroundColor: filter === key ? `${color}10` : COLORS.glassSurface,
                display: "flex", alignItems: "center", gap: "6px", transition: "all 0.18s",
              }}>
                <Box sx={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: filter === key ? color : COLORS.textDim, boxShadow: filter === key ? `0 0 5px ${color}` : "none", transition: "all 0.18s" }} />
                <Typography sx={{ fontSize: "11px", color: filter === key ? "#fff" : COLORS.textSecondary, fontWeight: filter === key ? 500 : 400, transition: "color 0.18s" }}>
                  {label}
                </Typography>
              </Box>
            </motion.div>
          ))}
        </Box>
      )}

      {/* Content */}
      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem">
          <CircularProgress sx={{ color: COLORS.teal }} />
        </Box>
      ) : nodes.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Box sx={{ mt: "4rem", textAlign: "center", p: "3rem", borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`, backgroundColor: COLORS.glassSurface }}>
            <Typography sx={{ fontSize: "11px", color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.12em", textTransform: "uppercase", mb: "0.75rem" }}>
              No assessment nodes yet
            </Typography>
            <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary, mb: "1.5rem", lineHeight: 1.6 }}>
              Create your first entity. The predict engine activates after 3 assessments per entity.
            </Typography>
            <Button onClick={() => setModalOpen(true)} sx={{
              background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color: "#0F1117", fontWeight: 700, fontSize: "12px",
              px: "1.5rem", py: "0.6rem", borderRadius: "8px",
              textTransform: "none", fontFamily: FONTS.mono,
              boxShadow: `0 0 20px ${COLORS.tealGlow}`,
            }}>
              + Create first assessment
            </Button>
          </Box>
        </motion.div>
      ) : filtered.length === 0 ? (
        <Typography sx={{ color: COLORS.textSecondary, mt: "2rem" }}>
          No entities match this filter.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          <AnimatePresence mode="popLayout">
            {filtered.map((node, i) => (
              <Grid item xs={12} sm={6} md={4} key={node._id}>
                <NodeCard node={node} onDelete={handleDelete} onReassess={setReassessTarget} index={i} />
              </Grid>
            ))}
          </AnimatePresence>
        </Grid>
      )}

      {/* Modals */}
      <NewAssessmentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCorruptDetected={node => setAuditSuggest(node)}
      />
      <ReassessModal
        node={reassessTarget}
        open={!!reassessTarget}
        onClose={() => setReassessTarget(null)}
      />
      <AutoAuditDialog
        node={auditSuggest}
        open={!!auditSuggest}
        onClose={() => setAuditSuggest(null)}
        onAccept={node => {
          setAuditSuggest(null);
          navigate("/audits", { state: { preselectedNode: node } });
        }}
      />
    </Box>
  );
};

export default AssessmentNodes;