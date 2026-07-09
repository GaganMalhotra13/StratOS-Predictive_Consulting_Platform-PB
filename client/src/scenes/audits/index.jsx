import React, { useState, useEffect } from "react";
import {
  Box, Grid, Typography, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Slider, CircularProgress, Alert, Tab, Tabs, Tooltip,
} from "@mui/material";
import AddIcon         from "@mui/icons-material/Add";
import LockIcon        from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "react-router-dom";
import {
  useGetAuditsQuery,
  useGetAssessmentsQuery,
  useCreateAuditMutation,
  useUpdateAuditMutation,
  useResolveAuditMutation,
  useDeleteAuditMutation,
} from "state/api";
import Header      from "components/Header";
import FlexBetween from "components/FlexBetween";
import { COLORS, FONTS, HEALTH, MOTION, PRIORITY_CONFIG } from "theme/constants";

// ─────────────────────────────────────────────────────────────────────────────
// Status badge
// ─────────────────────────────────────────────────────────────────────────────
const STATUS_CFG = {
  "Pending":     { color: COLORS.textSecondary, bg: "rgba(255,255,255,0.04)", border: COLORS.glassBorder, dot: COLORS.textDim   },
  "In Progress": { color: COLORS.amber,         bg: COLORS.amberDim,         border: COLORS.amberBorder, dot: COLORS.amber     },
  "Resolved":    { color: COLORS.teal,          bg: COLORS.tealDim,          border: COLORS.tealBorder,  dot: COLORS.teal      },
};

const StatusBadge = ({ status }) => {
  const c = STATUS_CFG[status] || STATUS_CFG["Pending"];
  return (
    <Box sx={{
      display: "inline-flex", alignItems: "center", gap: "5px",
      px: "8px", py: "3px", borderRadius: "5px",
      border: `1px solid ${c.border}`, backgroundColor: c.bg,
    }}>
      <Box sx={{
        width: 5, height: 5, borderRadius: "50%", backgroundColor: c.dot,
        animation: status === "In Progress" ? "inProg 1.6s infinite" : "none",
        "@keyframes inProg": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.35 } },
      }} />
      <Typography sx={{ fontSize: "9px", fontWeight: 600, letterSpacing: "0.06em", color: c.color, fontFamily: FONTS.mono }}>
        {status}
      </Typography>
    </Box>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Resolve dialog
// useResolveAuditMutation: { id, effectivenessScore }
// invalidates: ['Audit', 'Assessment', 'Notification', 'Dashboard']
// ─────────────────────────────────────────────────────────────────────────────
const ResolveDialog = ({ audit, open, onClose }) => {
  const [resolve, { isLoading }] = useResolveAuditMutation();
  const [effectiveness, setEff]  = useState(70);
  const [error, setError]        = useState("");
  const [done, setDone]          = useState(false);

  useEffect(() => {
    if (!open) { setError(""); setDone(false); setEff(70); }
  }, [open]);

  if (!audit) return null;

  const handleResolve = async () => {
    try {
      await resolve({ id: audit._id, effectivenessScore: effectiveness }).unwrap();
      setDone(true);
      setTimeout(onClose, 1000);
    } catch (err) {
      setError(err?.data?.message || "Resolve failed");
    }
  };

  const effColor = effectiveness >= 70 ? COLORS.teal : effectiveness >= 40 ? COLORS.amber : COLORS.red;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: { backgroundColor: COLORS.bgCard, border: `1px solid ${COLORS.glassBorder}`, borderRadius: "16px", backgroundImage: "none" } }}>
      <DialogTitle sx={{ pb: "0.5rem" }}>
        <Box sx={{ height: "2px", background: `linear-gradient(90deg, ${COLORS.teal}, transparent)`, mb: "1rem", borderRadius: "1px", boxShadow: `0 0 8px ${COLORS.teal}` }} />
        <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.teal, fontFamily: FONTS.mono, letterSpacing: "0.12em", textTransform: "uppercase", mb: "2px" }}>
          Resolve audit
        </Typography>
        <Typography sx={{ fontSize: "15px", fontWeight: 500, color: "#fff" }}>{audit.title}</Typography>
      </DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: "1rem" }}>{error}</Alert>}
        {done && (
          <Box sx={{ mb: "1rem", p: "0.75rem", borderRadius: "8px", border: `1px solid ${COLORS.tealBorder}`, backgroundColor: COLORS.tealDim, display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircleIcon sx={{ color: COLORS.teal, fontSize: 16 }} />
            <Typography sx={{ fontSize: "12px", color: COLORS.teal, fontFamily: FONTS.mono }}>
              Resolved — corrupt flag cleared, all panels updating…
            </Typography>
          </Box>
        )}

        {/* What resolving does */}
        <Box sx={{ p: "0.75rem", borderRadius: "8px", border: `1px solid ${COLORS.purpleBorder}`, backgroundColor: COLORS.purpleDim, mb: "1.2rem" }}>
          <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary, lineHeight: 1.65 }}>
            Resolving will:<br />
            • Clear the corrupt flag on the linked entity<br />
            • Calculate recovery velocity<br />
            • Update dashboard KPIs and notifications<br />
            • This action cannot be undone
          </Typography>
        </Box>

        <FlexBetween mb="6px">
          <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Effectiveness score
          </Typography>
          <Typography sx={{ fontSize: "22px", fontWeight: 700, color: effColor, fontFamily: FONTS.mono, textShadow: `0 0 10px ${effColor}66` }}>
            {effectiveness}<span style={{ fontSize: "11px", opacity: 0.5 }}>/100</span>
          </Typography>
        </FlexBetween>
        <Slider value={effectiveness} onChange={(_, v) => setEff(v)} min={0} max={100} step={1}
          sx={{ color: effColor, "& .MuiSlider-thumb": { boxShadow: `0 0 0 6px ${effColor}22` } }} />
        <Typography sx={{ fontSize: "10px", color: COLORS.textDim, mt: "4px" }}>
          Higher effectiveness = larger recovery velocity tracked in Analytics
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button onClick={onClose} sx={{ color: COLORS.textSecondary, textTransform: "none", fontSize: "12px" }}>Cancel</Button>
        <Button onClick={handleResolve} disabled={isLoading || done} sx={{
          background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
          color: "#0F1117", fontWeight: 700, fontSize: "12px",
          textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
          borderRadius: "8px", px: "1.4rem",
          boxShadow: `0 0 16px ${COLORS.tealGlow}`,
          "&.Mui-disabled": { background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.2)" },
        }}>
          {isLoading ? <CircularProgress size={14} sx={{ color: "#0F1117" }} /> : done ? "✓ Resolved" : "Confirm resolve →"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Create audit dialog
// Entity list rendered as clickable cards (not a dropdown)
// Accepts preselectedNode from navigation state
// ─────────────────────────────────────────────────────────────────────────────
const CreateAuditDialog = ({ open, onClose, preselectedNode }) => {
  const [create, { isLoading }]  = useCreateAuditMutation();
  const { data: nodes = [] }     = useGetAssessmentsQuery();
  const [error, setError]        = useState("");
  const [form, setForm]          = useState({
    linkedNodeId: "", title: "", description: "",
    priority: "Medium", projectedRoiRecovery: 0, effortHours: 0,
  });

  useEffect(() => {
    if (open && preselectedNode?._id) {
      setForm(p => ({ ...p, linkedNodeId: preselectedNode._id }));
    }
  }, [open, preselectedNode]);

  useEffect(() => {
    if (!open) {
      setError("");
      setForm({ linkedNodeId: "", title: "", description: "", priority: "Medium", projectedRoiRecovery: 0, effortHours: 0 });
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!form.linkedNodeId) { setError("Select an entity to audit."); return; }
    if (!form.title.trim()) { setError("Audit title is required."); return; }
    try {
      await create({
        linkedNodeId:         form.linkedNodeId,
        title:                form.title,
        description:          form.description,
        priority:             form.priority,
        projectedRoiRecovery: form.projectedRoiRecovery,
        effortHours:          form.effortHours,
        auditAction:          form.description, // AuditLog schema uses auditAction
      }).unwrap();
      onClose();
    } catch (err) {
      setError(err?.data?.message || "Failed to create audit");
    }
  };

  const pCfg = PRIORITY_CONFIG[form.priority] || PRIORITY_CONFIG.Medium;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth
      PaperProps={{ sx: { backgroundColor: COLORS.bgCard, border: `1px solid ${COLORS.glassBorder}`, borderRadius: "16px", backgroundImage: "none" } }}>
      <DialogTitle sx={{ pb: "0.5rem" }}>
        <Box sx={{ height: "2px", background: `linear-gradient(90deg, ${COLORS.teal}, transparent)`, mb: "1rem", borderRadius: "1px", boxShadow: `0 0 8px ${COLORS.teal}` }} />
        <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.teal, fontFamily: FONTS.mono, letterSpacing: "0.12em", textTransform: "uppercase", mb: "2px" }}>
          New audit blueprint
        </Typography>
        <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary }}>
          Define an intervention for a flagged entity
        </Typography>
      </DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: "1rem", mt: "0.5rem" }}>{error}</Alert>}

        {/* Entity selector — card list, not dropdown */}
        <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase", mb: "0.5rem", mt: "0.5rem" }}>
          Linked entity
        </Typography>
        {nodes.length === 0 ? (
          <Box sx={{ p: "0.75rem", borderRadius: "8px", border: `1px solid ${COLORS.glassBorder}`, backgroundColor: COLORS.glassSurface, mb: "1rem" }}>
            <Typography sx={{ fontSize: "12px", color: COLORS.textDim }}>
              No assessment nodes found. Create an assessment first.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: "5px", mb: "1rem", maxHeight: "180px", overflowY: "auto" }}>
            {nodes.map(node => {
              const isSelected = form.linkedNodeId === node._id;
              const color      = HEALTH.getColor(node.healthScore);
              return (
                <motion.div key={node._id} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Box
                    onClick={() => setForm(p => ({ ...p, linkedNodeId: node._id }))}
                    sx={{
                      p: "0.65rem 0.9rem", borderRadius: "8px", cursor: "pointer",
                      border: `1px solid ${isSelected ? color + "55" : COLORS.glassBorder}`,
                      backgroundColor: isSelected ? `${color}08` : COLORS.glassSurface,
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      transition: "all 0.15s",
                      "&:hover": { borderColor: COLORS.glassBorderHover },
                    }}
                  >
                    <Box display="flex" alignItems="center" gap="10px">
                      <Box sx={{
                        width: 7, height: 7, borderRadius: "50%", backgroundColor: color, flexShrink: 0,
                        animation: node.isCorruptFlag ? "cp 1.5s infinite" : "none",
                        "@keyframes cp": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.3 } },
                        boxShadow: node.isCorruptFlag ? `0 0 6px ${COLORS.red}` : "none",
                      }} />
                      <Box>
                        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#fff" }}>
                          {node.targetEntity}
                          {node.isCorruptFlag && (
                            <span style={{ marginLeft: "6px", fontSize: "8px", color: COLORS.red, fontFamily: FONTS.mono }}>CORRUPT</span>
                          )}
                        </Typography>
                        <Typography sx={{ fontSize: "10px", color: COLORS.textDim, fontFamily: FONTS.mono }}>
                          {node.frameworkType} · {node.category}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography sx={{ fontSize: "15px", fontWeight: 700, color, fontFamily: FONTS.mono, textShadow: `0 0 8px ${color}44` }}>
                      {node.healthScore}
                    </Typography>
                  </Box>
                </motion.div>
              );
            })}
          </Box>
        )}

        <TextField fullWidth required label="Audit title" value={form.title}
          onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
          margin="normal" size="small" placeholder="e.g. Emergency supply chain review" />

        <TextField fullWidth multiline rows={2} label="Description / scope"
          value={form.description}
          onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          margin="normal" size="small" placeholder="Scope of the intervention…" />

        <TextField select fullWidth label="Priority" value={form.priority}
          onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
          margin="normal" size="small"
          sx={{ "& .MuiInputBase-root": { color: pCfg.color } }}>
          {Object.entries(PRIORITY_CONFIG).map(([p, cfg]) => (
            <MenuItem key={p} value={p}>
              <Box display="flex" alignItems="center" gap="8px">
                <Box sx={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: cfg.color, boxShadow: `0 0 5px ${cfg.color}` }} />
                {p}
              </Box>
            </MenuItem>
          ))}
        </TextField>

        <Box display="flex" gap="1rem">
          <TextField fullWidth label="Projected ROI recovery (₹)" type="number"
            value={form.projectedRoiRecovery}
            onChange={e => setForm(p => ({ ...p, projectedRoiRecovery: Number(e.target.value) }))}
            margin="normal" size="small" />
          <TextField fullWidth label="Effort estimate (hours)" type="number"
            value={form.effortHours}
            onChange={e => setForm(p => ({ ...p, effortHours: Number(e.target.value) }))}
            margin="normal" size="small" />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button onClick={onClose} sx={{ color: COLORS.textSecondary, textTransform: "none", fontSize: "12px" }}>Cancel</Button>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button onClick={handleSubmit} disabled={isLoading} sx={{
            background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
            color: "#0F1117", fontWeight: 700, fontSize: "12px",
            textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
            borderRadius: "8px", px: "1.4rem",
            boxShadow: `0 0 20px ${COLORS.tealGlow}`,
            "&.Mui-disabled": { background: "rgba(255,255,255,0.05)" },
          }}>
            {isLoading ? <CircularProgress size={14} sx={{ color: "#0F1117" }} /> : "Create audit →"}
          </Button>
        </motion.div>
      </DialogActions>
    </Dialog>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Audit card
// linkedNodeId is populated: { targetEntity, healthScore, isCorruptFlag, category }
// ─────────────────────────────────────────────────────────────────────────────
const AuditCard = ({ audit, onResolve, onStart, onDelete, index }) => {
  const pCfg       = PRIORITY_CONFIG[audit.priority] || PRIORITY_CONFIG.Medium;
  const isResolved = audit.status === "Resolved";
  const isInProg   = audit.status === "In Progress";
  const isPending  = audit.status === "Pending";

  // linkedNodeId populated from backend
  const linked = audit.linkedNodeId;

  return (
    <motion.div
      initial={MOTION.fadeUp.initial}
      animate={MOTION.fadeUp.animate}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={MOTION.stagger(index)}
      layout
    >
      <Box sx={{
        borderRadius: "12px",
        border: `1px solid ${isResolved ? COLORS.tealBorder : COLORS.glassBorder}`,
        backgroundColor: COLORS.bgCard, backdropFilter: "blur(10px)", overflow: "hidden",
        opacity: isResolved ? 0.72 : 1,
        transition: "all 0.2s",
        "&:hover": { borderColor: isResolved ? COLORS.tealBorder : COLORS.glassBorderHover, boxShadow: isResolved ? "none" : `0 0 18px rgba(0,255,209,0.04)` },
      }}>
        {/* Priority accent line */}
        <Box sx={{ height: "2px", background: `linear-gradient(90deg, ${pCfg.color}, transparent)`, opacity: isResolved ? 0.3 : 0.7 }} />

        <Box p="1.2rem">
          <FlexBetween mb="0.6rem">
            <Box display="flex" alignItems="center" gap="7px" flexWrap="wrap">
              {/* Priority badge */}
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: "4px", px: "7px", py: "2px", borderRadius: "4px", border: `1px solid ${pCfg.border}`, backgroundColor: pCfg.bg }}>
                <Box sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: pCfg.color }} />
                <Typography sx={{ fontSize: "8px", fontWeight: 700, color: pCfg.color, fontFamily: FONTS.mono, letterSpacing: "0.06em" }}>{audit.priority}</Typography>
              </Box>
              <StatusBadge status={audit.status} />
            </Box>
            <Box display="flex" alignItems="center" gap="5px">
              <Typography sx={{ fontSize: "10px", color: COLORS.textDim, fontFamily: FONTS.mono }}>
                {new Date(audit.createdAt).toLocaleDateString("en-IN")}
              </Typography>
              {!isResolved && (
                <IconButton size="small" onClick={() => onDelete(audit._id)}
                  sx={{ color: COLORS.textDim, "&:hover": { color: COLORS.red }, transition: "color 0.2s", p: "2px" }}>
                  <DeleteOutlineIcon sx={{ fontSize: 13 }} />
                </IconButton>
              )}
            </Box>
          </FlexBetween>

          <Typography sx={{ fontSize: "13px", fontWeight: 500, color: COLORS.textPrimary, mb: "4px" }}>
            {audit.title}
          </Typography>

          {/* Linked entity info */}
          {linked && (
            <Box display="flex" alignItems="center" gap="6px" mb="0.55rem">
              <Box sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: HEALTH.getColor(linked.healthScore ?? 0), flexShrink: 0 }} />
              <Typography sx={{ fontSize: "10px", color: COLORS.textSecondary, fontFamily: FONTS.mono }}>
                {linked.targetEntity ?? "—"} · {linked.frameworkType ?? ""} ·{" "}
                <span style={{ color: HEALTH.getColor(linked.healthScore ?? 0) }}>
                  {linked.healthScore ?? "—"}
                </span>
              </Typography>
            </Box>
          )}

          {audit.description && (
            <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary, lineHeight: 1.6, mb: "0.75rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {audit.description || audit.auditAction}
            </Typography>
          )}

          {/* Metrics */}
          <Box display="flex" gap="1.5rem" mb="0.75rem" flexWrap="wrap">
            {[
              { label: "ROI target",    value: audit.projectedRoiRecovery > 0 ? `₹${audit.projectedRoiRecovery.toLocaleString("en-IN")}` : "—", color: COLORS.teal },
              { label: "Effort",        value: audit.effortHours > 0 ? `${audit.effortHours}h` : "—",                                             color: COLORS.textSecondary },
              ...(isResolved ? [{ label: "Effectiveness", value: `${audit.effectivenessScore ?? 0}/100`, color: HEALTH.getColor((audit.effectivenessScore ?? 0) * 0.7) }] : []),
            ].map(({ label, value, color }) => (
              <Box key={label}>
                <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.06em", mb: "1px" }}>{label}</Typography>
                <Typography sx={{ fontSize: "12px", fontWeight: 600, color, fontFamily: FONTS.mono }}>{value}</Typography>
              </Box>
            ))}
          </Box>

          {/* ─── ACTIONS — the core UX fix ───────────────────────────────── */}
          {isResolved ? (
            // RESOLVED — final state, no actions
            <Box sx={{ display: "flex", alignItems: "center", gap: "6px", py: "0.5rem", px: "0.75rem", borderRadius: "7px", border: `1px solid ${COLORS.tealBorder}`, backgroundColor: COLORS.tealDim }}>
              <CheckCircleIcon sx={{ fontSize: 13, color: COLORS.teal }} />
              <Typography sx={{ fontSize: "10px", fontWeight: 600, color: COLORS.teal, fontFamily: FONTS.mono }}>
                Resolved {audit.resolvedAt ? `· ${new Date(audit.resolvedAt).toLocaleDateString("en-IN")}` : ""}
              </Typography>
            </Box>
          ) : isInProg ? (
            // IN PROGRESS — one-way lock shown explicitly, can only resolve
            <Box display="flex" gap="0.5rem" alignItems="stretch">
              <Tooltip title="Once started, an audit cannot go back to Pending" placement="top" arrow>
                <Box sx={{
                  display: "flex", alignItems: "center", gap: "5px",
                  flex: 1, py: "0.4rem", px: "0.75rem", borderRadius: "7px",
                  border: `1px solid ${COLORS.amberBorder}`, backgroundColor: COLORS.amberDim,
                  cursor: "help",
                }}>
                  <LockIcon sx={{ fontSize: 10, color: COLORS.amber }} />
                  <Typography sx={{ fontSize: "9px", fontWeight: 600, color: COLORS.amber, fontFamily: FONTS.mono }}>
                    In progress · locked
                  </Typography>
                </Box>
              </Tooltip>
              <Button size="small" onClick={() => onResolve(audit)} sx={{
                fontSize: "10px", textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
                fontWeight: 700, color: "#0F1117",
                background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                borderRadius: "7px", py: "0.4rem", px: "1rem", flexShrink: 0,
                boxShadow: `0 0 10px ${COLORS.tealGlow}`,
              }}>
                Resolve ✓
              </Button>
            </Box>
          ) : (
            // PENDING — can start or resolve directly
            <Box display="flex" gap="0.5rem">
              <Button size="small" fullWidth onClick={() => onStart(audit._id)} sx={{
                fontSize: "10px", textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
                color: COLORS.textSecondary,
                border: `1px solid ${COLORS.glassBorder}`, borderRadius: "7px", py: "0.4rem",
                "&:hover": { backgroundColor: COLORS.glassSurface, borderColor: COLORS.glassBorderHover },
              }}>
                Start →
              </Button>
              <Button size="small" fullWidth onClick={() => onResolve(audit)} sx={{
                fontSize: "10px", textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
                fontWeight: 700, color: "#0F1117",
                background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                borderRadius: "7px", py: "0.4rem",
                boxShadow: `0 0 10px ${COLORS.tealGlow}`,
              }}>
                Resolve ✓
              </Button>
            </Box>
          )}
        </Box>
      </Box>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
const AuditPipeline = () => {
  const locationState = useLocation().state;
  const [tab,            setTab]            = useState(0);
  const [createOpen,     setCreateOpen]     = useState(false);
  const [resolveTarget,  setResolveTarget]  = useState(null);

  const { data: audits = [], isLoading } = useGetAuditsQuery();
  const [updateAudit]  = useUpdateAuditMutation();
  const [deleteAudit]  = useDeleteAuditMutation();

  // Auto-open create dialog when navigated here with a preselected node
  useEffect(() => {
    if (locationState?.preselectedNode) setCreateOpen(true);
  }, [locationState]);

  const handleStart = async (id) => {
    await updateAudit({ id, status: "In Progress" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this audit?")) return;
    await deleteAudit(id);
  };

  const TAB_DEFS = [
    { label: "Active",      fn: a => a.status !== "Resolved"    },
    { label: "Pending",     fn: a => a.status === "Pending"     },
    { label: "In Progress", fn: a => a.status === "In Progress" },
    { label: "Resolved",    fn: a => a.status === "Resolved"    },
  ];

  const counts = {
    active:     audits.filter(a => a.status !== "Resolved").length,
    pending:    audits.filter(a => a.status === "Pending").length,
    inProgress: audits.filter(a => a.status === "In Progress").length,
    resolved:   audits.filter(a => a.status === "Resolved").length,
  };

  const TAB_LABELS = [
    `Active (${counts.active})`,
    `Pending (${counts.pending})`,
    `In Progress (${counts.inProgress})`,
    `Resolved (${counts.resolved})`,
  ];

  const filtered = audits.filter(TAB_DEFS[tab].fn);

  return (
    <Box m="1.5rem 2rem">
      <FlexBetween mb="1.5rem">
        <Header title="AUDIT PIPELINE" subtitle={`${counts.active} active · ${counts.resolved} resolved`} />
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button
            startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={() => setCreateOpen(true)}
            sx={{
              background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color: "#0F1117", fontWeight: 700, fontSize: "12px",
              px: "1.2rem", py: "0.5rem", borderRadius: "8px",
              textTransform: "none", fontFamily: FONTS.mono, letterSpacing: "0.06em",
              boxShadow: `0 0 20px ${COLORS.tealGlow}`,
              "&:hover": { boxShadow: `0 0 30px ${COLORS.tealGlow}` },
            }}
          >
            New audit
          </Button>
        </motion.div>
      </FlexBetween>

      {/* Tabs */}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{
        mb: "1.5rem",
        "& .MuiTabs-indicator": { backgroundColor: COLORS.teal, height: "1.5px" },
        "& .MuiTab-root": { textTransform: "none", fontFamily: FONTS.mono, fontSize: "11px", letterSpacing: "0.06em", color: COLORS.textDim, minHeight: "36px", padding: "6px 14px" },
        "& .Mui-selected": { color: `${COLORS.teal} !important` },
      }}>
        {TAB_LABELS.map(l => <Tab key={l} label={l} />)}
      </Tabs>

      {/* Content */}
      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem">
          <CircularProgress sx={{ color: COLORS.teal }} />
        </Box>
      ) : audits.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Box sx={{ mt: "4rem", textAlign: "center", p: "3rem", borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`, backgroundColor: COLORS.glassSurface }}>
            <Typography sx={{ fontSize: "11px", color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.12em", textTransform: "uppercase", mb: "0.75rem" }}>
              No audits yet
            </Typography>
            <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary, mb: "1.5rem", lineHeight: 1.6 }}>
              Create an audit when an entity is flagged corrupt, or proactively for high-risk entities.
            </Typography>
            <Button onClick={() => setCreateOpen(true)} sx={{
              background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color: "#0F1117", fontWeight: 700, fontSize: "12px",
              px: "1.5rem", py: "0.6rem", borderRadius: "8px",
              textTransform: "none", fontFamily: FONTS.mono,
              boxShadow: `0 0 20px ${COLORS.tealGlow}`,
            }}>
              + Create first audit
            </Button>
          </Box>
        </motion.div>
      ) : filtered.length === 0 ? (
        <Typography sx={{ color: COLORS.textSecondary, mt: "2rem", textAlign: "center" }}>
          No audits in this category.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          <AnimatePresence mode="popLayout">
            {filtered.map((audit, i) => (
              <Grid item xs={12} sm={6} md={4} key={audit._id}>
                <AuditCard
                  audit={audit} index={i}
                  onResolve={setResolveTarget}
                  onStart={handleStart}
                  onDelete={handleDelete}
                />
              </Grid>
            ))}
          </AnimatePresence>
        </Grid>
      )}

      {/* Dialogs */}
      <CreateAuditDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        preselectedNode={locationState?.preselectedNode}
      />
      <ResolveDialog
        audit={resolveTarget}
        open={!!resolveTarget}
        onClose={() => setResolveTarget(null)}
      />
    </Box>
  );
};

export default AuditPipeline;