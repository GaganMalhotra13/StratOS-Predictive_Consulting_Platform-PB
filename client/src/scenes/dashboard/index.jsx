import React, { useState } from "react";
import {
  Box, Grid, Typography, Button, Skeleton, CircularProgress,
} from "@mui/material";
import TrendingUpIcon   from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartTooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";
import {
  useGetDashboardStatsQuery,
  useGetHealthTrendQuery,
  useGetActivityFeedQuery,
  useGetCorruptNodesQuery,
  useGetAiAnalysisQuery,         // ← only if you have this endpoint; falls back gracefully
} from "state/api";
import Header      from "components/Header";
import FlexBetween from "components/FlexBetween";
import { COLORS, FONTS, HEALTH, MOTION } from "theme/constants";

// ─────────────────────────────────────────────────────────────────────────────
// KPI Card
// ─────────────────────────────────────────────────────────────────────────────
const KpiCard = ({ title, value, sub, color, loading, index }) => (
  <motion.div
    initial={MOTION.fadeUp.initial}
    animate={MOTION.fadeUp.animate}
    transition={MOTION.stagger(index)}
    style={{ height: "100%" }}
  >
    <Box sx={{
      borderRadius: "12px",
      border: `1px solid ${color}18`,
      backgroundColor: COLORS.bgCard,
      backdropFilter: "blur(10px)",
      p: "1.2rem 1.4rem",
      height: "100%",
      position: "relative",
      overflow: "hidden",
      transition: "border-color 0.2s, box-shadow 0.2s",
      "&:hover": {
        borderColor: `${color}35`,
        boxShadow: `0 0 20px ${color}08`,
      },
    }}>
      {/* corner glow */}
      <Box sx={{
        position: "absolute", top: 0, right: 0,
        width: 80, height: 80,
        background: `radial-gradient(circle at top right, ${color}07, transparent 70%)`,
        pointerEvents: "none",
      }} />
      <Typography sx={{
        fontSize: "10px", fontWeight: 500, letterSpacing: "0.08em",
        color: COLORS.textSecondary, textTransform: "uppercase", mb: "0.6rem",
      }}>
        {title}
      </Typography>
      {loading
        ? <Skeleton variant="text" width={90} height={40} sx={{ bgcolor: COLORS.glassSurface }} />
        : (
          <Typography sx={{
            fontSize: "28px", fontWeight: 700, color,
            fontFamily: FONTS.mono, lineHeight: 1.1, mb: "4px",
            textShadow: `0 0 20px ${color}44`,
          }}>
            {value}
          </Typography>
        )
      }
      <Typography sx={{ fontSize: "11px", color: COLORS.textDim }}>{sub}</Typography>
    </Box>
  </motion.div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Chart tooltip
// ─────────────────────────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value ?? 0;
  return (
    <Box sx={{
      backgroundColor: COLORS.bgOverlay,
      border: `1px solid ${COLORS.glassBorder}`,
      borderRadius: "8px", p: "0.6rem 0.9rem",
      backdropFilter: "blur(12px)",
    }}>
      <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.mono, mb: "2px" }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: "14px", fontWeight: 700, color: HEALTH.getColor(val), fontFamily: FONTS.mono }}>
        {val} avg health
      </Typography>
      {payload[1] && (
        <Typography sx={{ fontSize: "10px", color: COLORS.red, fontFamily: FONTS.mono }}>
          {payload[1].value} corrupt
        </Typography>
      )}
    </Box>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Guided empty state — shown when zero entities exist
// ─────────────────────────────────────────────────────────────────────────────
const GuidedStart = ({ navigate }) => {
  const steps = [
    {
      num: "01", color: COLORS.teal,
      title: "Create an assessment",
      desc:   "Go to Assessment Nodes. Submit any entity — vendor, client, department, or market.",
      cta: "Open Nodes →", path: "/nodes",
    },
    {
      num: "02", color: COLORS.amber,
      title: "Re-assess 2 more times",
      desc:   "The predict engine needs 3 data points per entity to calculate the moving average and detect trends.",
      cta: null,
    },
    {
      num: "03", color: COLORS.red,
      title: "Engine flags corruption",
      desc:   "If a declining trend is detected the entity is auto-flagged and financial loss is extrapolated.",
      cta: null,
    },
    {
      num: "04", color: COLORS.purple,
      title: "Create & resolve an audit",
      desc:   "Go to Audit Pipeline, create an intervention, and resolve it to clear the corrupt flag.",
      cta: "Open Audits →", path: "/audits",
    },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
      <Box sx={{
        mt: "2rem", p: "2rem", borderRadius: "14px",
        border: `1px solid ${COLORS.glassBorder}`,
        backgroundColor: COLORS.glassSurface,
      }}>
        <Typography sx={{
          fontSize: "11px", fontWeight: 700, letterSpacing: "0.14em",
          color: COLORS.textDim, fontFamily: FONTS.mono,
          textTransform: "uppercase", mb: "0.5rem",
        }}>
          Getting started
        </Typography>
        <Typography sx={{ fontSize: "13px", color: COLORS.textSecondary, mb: "2rem", lineHeight: 1.6 }}>
          No entities are being monitored yet. Follow these four steps to activate the APR framework.
        </Typography>
        <Grid container spacing={2}>
          {steps.map(({ num, color, title, desc, cta, path }, i) => (
            <Grid item xs={12} sm={6} key={num}>
              <motion.div
                initial={MOTION.fadeUp.initial}
                animate={MOTION.fadeUp.animate}
                transition={MOTION.stagger(i)}
              >
                <Box sx={{
                  p: "1.2rem", borderRadius: "10px",
                  border: `1px solid ${color}18`,
                  backgroundColor: `${color}05`,
                  height: "100%", display: "flex", flexDirection: "column", gap: "0.5rem",
                }}>
                  <Box display="flex" alignItems="center" gap="10px">
                    <Typography sx={{
                      fontSize: "22px", fontWeight: 700,
                      color: `${color}40`, fontFamily: FONTS.mono, lineHeight: 1,
                    }}>
                      {num}
                    </Typography>
                    <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#fff" }}>
                      {title}
                    </Typography>
                  </Box>
                  <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary, lineHeight: 1.65, flex: 1 }}>
                    {desc}
                  </Typography>
                  {cta && (
                    <Button
                      size="small"
                      onClick={() => navigate(path)}
                      sx={{
                        fontSize: "10px", textTransform: "none",
                        fontFamily: FONTS.mono, letterSpacing: "0.06em",
                        color, border: `1px solid ${color}33`,
                        borderRadius: "6px", px: "10px", py: "3px",
                        backgroundColor: `${color}08`, alignSelf: "flex-start",
                        "&:hover": { backgroundColor: `${color}14` },
                      }}
                    >
                      {cta}
                    </Button>
                  )}
                </Box>
              </motion.div>
            </Grid>
          ))}
        </Grid>
      </Box>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// AI Panel — lazy, only fires when user clicks
// ─────────────────────────────────────────────────────────────────────────────
const AiPanel = () => {
  const [triggered, setTriggered] = useState(false);
  // useGetAiAnalysisQuery may not exist in every build — use try/catch pattern:
  let data, isLoading;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const result = useGetAiAnalysisQuery(undefined, { skip: !triggered });
    data = result.data;
    isLoading = result.isLoading || result.isFetching;
  } catch {
    data = null; isLoading = false;
  }

  return (
    <Box sx={{
      borderRadius: "12px",
      border: `1px solid rgba(139,92,246,0.2)`,
      backgroundColor: COLORS.bgCard,
      backdropFilter: "blur(10px)",
      p: "1.4rem", height: "100%",
    }}>
      <FlexBetween mb="1rem">
        <Box>
          <Typography sx={{
            fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em",
            color: COLORS.textDim, fontFamily: FONTS.mono,
            textTransform: "uppercase", mb: "2px",
          }}>
            AI Portfolio Analysis
          </Typography>
          <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary }}>
            Pattern detection across all entities
          </Typography>
        </Box>
        <Box sx={{
          width: 7, height: 7, borderRadius: "50%",
          backgroundColor: COLORS.purple,
          boxShadow: `0 0 8px ${COLORS.purpleGlow}`,
        }} />
      </FlexBetween>

      {!triggered ? (
        <Box sx={{ textAlign: "center", py: "1.5rem" }}>
          <Typography sx={{ fontSize: "12px", color: COLORS.textSecondary, mb: "1rem", lineHeight: 1.6 }}>
            Run a portfolio-level analysis to detect cross-entity patterns and systemic risks.
          </Typography>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button
              onClick={() => setTriggered(true)}
              sx={{
                background: "linear-gradient(135deg, #8B5CF6, #6D28D9)",
                color: "#fff", fontWeight: 600, fontSize: "12px",
                textTransform: "none", fontFamily: FONTS.mono,
                borderRadius: "8px", px: "1.2rem",
                boxShadow: "0 0 16px rgba(139,92,246,0.2)",
              }}
            >
              Run analysis →
            </Button>
          </motion.div>
        </Box>
      ) : isLoading ? (
        <Box>
          {[1, 2, 3].map(i => (
            <Skeleton key={i} variant="text" height={18}
              sx={{ bgcolor: COLORS.glassSurface, mb: "0.5rem", borderRadius: "4px" }} />
          ))}
        </Box>
      ) : data ? (
        <Box>
          {data.summary && (
            <Typography sx={{ fontSize: "12px", color: COLORS.textSecondary, lineHeight: 1.7, mb: "0.75rem" }}>
              {data.summary}
            </Typography>
          )}
          {data.patterns?.map((p, i) => (
            <Box key={i} display="flex" gap="8px" mb="4px" alignItems="flex-start">
              <Box sx={{ width: 4, height: 4, borderRadius: "50%", backgroundColor: COLORS.purple, mt: "6px", flexShrink: 0 }} />
              <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary, lineHeight: 1.6 }}>
                {p}
              </Typography>
            </Box>
          ))}
        </Box>
      ) : (
        <Typography sx={{ fontSize: "12px", color: COLORS.textDim, textAlign: "center", pt: "1rem" }}>
          Add more entities to enable portfolio-level analysis.
        </Typography>
      )}
    </Box>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard
// ─────────────────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const navigate = useNavigate();

  // API — exact hook names and response shapes from state/api.js
  const { data: stats,    isLoading: statsLoading   } = useGetDashboardStatsQuery();
  const { data: trend = [],isLoading: trendLoading  } = useGetHealthTrendQuery();
  const { data: feed = [], isLoading: feedLoading   } = useGetActivityFeedQuery();
  const { data: corrupt= [],isLoading: corruptLoading} = useGetCorruptNodesQuery();

  // stats shape: { totalEntities, corruptNodes (count), totalLossAtRisk,
  //               totalRoiPotential, avgHealthScore, pendingAudits, resolvedAudits, unreadNotifications }
  const loading    = statsLoading;
  const hasData    = !loading && (stats?.totalEntities ?? 0) > 0;

  const avgHealth  = stats?.avgHealthScore ?? 0;

  const kpis = [
    {
      title: "Total entities",   index: 0,
      value: loading ? "—" : stats?.totalEntities ?? 0,
      sub:   "under active monitoring",
      color: COLORS.blue,
    },
    {
      title: "Corrupt nodes",    index: 1,
      value: loading ? "—" : stats?.corruptNodes ?? 0,
      sub:   stats?.corruptNodes > 0 ? "immediate action required" : "all entities stable",
      color: (stats?.corruptNodes ?? 0) > 0 ? COLORS.red : COLORS.teal,
    },
    {
      title: "Loss at risk",     index: 2,
      value: loading ? "—" : `₹${(stats?.totalLossAtRisk ?? 0).toLocaleString("en-IN")}`,
      sub:   "extrapolated from corrupt entities",
      color: (stats?.totalLossAtRisk ?? 0) > 0 ? COLORS.amber : COLORS.textDim,
    },
    {
      title: "Portfolio health", index: 3,
      value: loading ? "—" : avgHealth,
      sub:   HEALTH.getLabel(avgHealth),
      color: HEALTH.getColor(avgHealth),
    },
  ];

  return (
    <Box m="1.5rem 2rem">
      {/* Header row */}
      <FlexBetween mb="1.5rem">
        <Header title="COMMAND CENTER" subtitle="Real-time portfolio health overview" />
        <Box sx={{
          display: "flex", alignItems: "center", gap: "6px",
          px: "10px", py: "4px", borderRadius: "6px",
          border: `1px solid ${COLORS.tealBorder}`,
          backgroundColor: COLORS.tealDim,
        }}>
          <Box sx={{
            width: 6, height: 6, borderRadius: "50%",
            backgroundColor: COLORS.teal,
            animation: "livePulse 2s infinite",
            "@keyframes livePulse": {
              "0%, 100%": { opacity: 1 },
              "50%":      { opacity: 0.5 },
            },
          }} />
          <Typography sx={{ fontSize: "9px", fontWeight: 700, color: COLORS.teal, fontFamily: FONTS.mono, letterSpacing: "0.1em" }}>
            SYSTEM LIVE
          </Typography>
        </Box>
      </FlexBetween>

      {/* KPI row */}
      <Grid container spacing={2} mb="1.5rem">
        {kpis.map(k => (
          <Grid item xs={12} sm={6} md={3} key={k.title}>
            <KpiCard {...k} loading={loading} />
          </Grid>
        ))}
      </Grid>

      {/* Empty state OR content */}
      {!loading && !hasData ? (
        <GuidedStart navigate={navigate} />
      ) : (
        <>
          {/* Row 2: trend chart + activity feed */}
          <Grid container spacing={2} mb="1.5rem">
            {/* Health trend — from useGetHealthTrendQuery, returns { date, avgHealth, corruptCount }[] */}
            <Grid item xs={12} md={8}>
              <Box sx={{
                borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`,
                backgroundColor: COLORS.bgCard, backdropFilter: "blur(10px)", p: "1.4rem",
              }}>
                <Typography sx={{
                  fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em",
                  color: COLORS.textDim, fontFamily: FONTS.mono,
                  textTransform: "uppercase", mb: "1rem",
                }}>
                  Health trend — last 30 days
                </Typography>
                {trendLoading ? (
                  <Skeleton variant="rectangular" height={200}
                    sx={{ bgcolor: COLORS.glassSurface, borderRadius: "8px" }} />
                ) : trend.length === 0 ? (
                  <Box sx={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Typography sx={{ fontSize: "11px", color: COLORS.textDim }}>
                      Chart populates after multiple assessments are submitted
                    </Typography>
                  </Box>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="hGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={COLORS.teal} stopOpacity={0.15} />
                          <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 8" stroke={COLORS.glassBorder} vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: COLORS.textDim, fontFamily: FONTS.mono }}
                        tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: COLORS.textDim, fontFamily: FONTS.mono }}
                        tickLine={false} axisLine={false} />
                      <ReferenceLine y={40} stroke={COLORS.redBorder} strokeDasharray="4 4" />
                      <RechartTooltip content={<ChartTooltip />} />
                      <Area type="monotone" dataKey="avgHealth"
                        stroke={COLORS.teal} strokeWidth={2}
                        fill="url(#hGrad)"
                        dot={false}
                        activeDot={{ r: 4, fill: COLORS.teal, strokeWidth: 0 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </Box>
            </Grid>

            {/* Activity feed — from useGetActivityFeedQuery, returns { type, message, entityName, createdAt }[] */}
            <Grid item xs={12} md={4}>
              <Box sx={{
                borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`,
                backgroundColor: COLORS.bgCard, backdropFilter: "blur(10px)",
                p: "1.4rem", height: "100%", overflowY: "auto", maxHeight: "280px",
              }}>
                <Typography sx={{
                  fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em",
                  color: COLORS.textDim, fontFamily: FONTS.mono,
                  textTransform: "uppercase", mb: "1rem",
                }}>
                  Recent activity
                </Typography>
                {feedLoading
                  ? [1, 2, 3, 4].map(i => <Skeleton key={i} variant="text"
                      sx={{ bgcolor: COLORS.glassSurface, mb: "0.5rem" }} />)
                  : feed.length === 0
                  ? <Typography sx={{ fontSize: "11px", color: COLORS.textDim }}>No activity yet</Typography>
                  : feed.map((ev, i) => {
                    const dot = ev.type === "CorruptionDetected" ? COLORS.red
                              : ev.type === "Resolved"          ? COLORS.teal : COLORS.amber;
                    return (
                      <FlexBetween key={ev.id ?? i} sx={{
                        py: "0.55rem",
                        borderBottom: `1px solid ${COLORS.glassBorder}`,
                        "&:last-child": { borderBottom: "none" },
                      }}>
                        <Box display="flex" alignItems="center" gap="8px">
                          <Box sx={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: dot, flexShrink: 0 }} />
                          <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary }}>
                            {ev.entityName || ev.message?.slice(0, 30)}
                          </Typography>
                        </Box>
                        <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.mono, flexShrink: 0 }}>
                          {new Date(ev.createdAt).toLocaleDateString("en-IN")}
                        </Typography>
                      </FlexBetween>
                    );
                  })
                }
              </Box>
            </Grid>
          </Grid>

          {/* Critical flags — from useGetCorruptNodesQuery */}
          <AnimatePresence>
            {corrupt.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Box sx={{
                  borderRadius: "12px",
                  border: `1px solid ${COLORS.redBorder}`,
                  backgroundColor: COLORS.bgCard,
                  backdropFilter: "blur(10px)",
                  p: "1.4rem", mb: "1.5rem",
                  boxShadow: `0 0 30px ${COLORS.redGlow}`,
                }}>
                  <FlexBetween mb="1rem">
                    <Box display="flex" alignItems="center" gap="8px">
                      <Box sx={{
                        width: 8, height: 8, borderRadius: "50%",
                        backgroundColor: COLORS.red, boxShadow: `0 0 8px ${COLORS.red}`,
                        animation: "cPulse 1.5s infinite",
                        "@keyframes cPulse": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.3 } },
                      }} />
                      <Typography sx={{
                        fontSize: "11px", fontWeight: 700, letterSpacing: "0.1em",
                        color: COLORS.red, fontFamily: FONTS.mono, textTransform: "uppercase",
                      }}>
                        Critical flags — {corrupt.length} node{corrupt.length > 1 ? "s" : ""} corrupt
                      </Typography>
                    </Box>
                    <Button size="small" onClick={() => navigate("/audits")}
                      sx={{
                        fontSize: "10px", textTransform: "none", fontFamily: FONTS.mono,
                        color: COLORS.red, border: `1px solid ${COLORS.redBorder}`,
                        borderRadius: "6px", px: "10px", py: "3px", backgroundColor: COLORS.redDim,
                        "&:hover": { backgroundColor: "rgba(255,68,68,0.12)" },
                      }}>
                      View audit pipeline →
                    </Button>
                  </FlexBetween>
                  <Grid container spacing={1.5}>
                    {corrupt.map((node, i) => (
                      <Grid item xs={12} sm={6} md={4} key={node._id}>
                        <motion.div initial={MOTION.fadeUp.initial} animate={MOTION.fadeUp.animate} transition={MOTION.stagger(i)}>
                          <Box sx={{
                            p: "0.9rem 1rem", borderRadius: "8px",
                            border: `1px solid ${COLORS.redBorder}`, backgroundColor: COLORS.redDim,
                          }}>
                            <FlexBetween mb="6px">
                              <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#fff" }}>
                                {node.targetEntity}
                              </Typography>
                              <Typography sx={{ fontSize: "15px", fontWeight: 700, color: COLORS.red, fontFamily: FONTS.mono }}>
                                {node.healthScore}
                              </Typography>
                            </FlexBetween>
                            {(node.extrapolatedLoss ?? 0) > 0 && (
                              <Typography sx={{ fontSize: "10px", color: COLORS.red, fontFamily: FONTS.mono, mb: "8px" }}>
                                ₹{node.extrapolatedLoss.toLocaleString("en-IN")} at risk
                              </Typography>
                            )}
                            <Button fullWidth size="small"
                              onClick={() => navigate("/audits", { state: { preselectedNode: node } })}
                              sx={{
                                fontSize: "9px", textTransform: "none", fontFamily: FONTS.mono,
                                letterSpacing: "0.06em", fontWeight: 700, color: "#fff",
                                background: `linear-gradient(135deg, ${COLORS.red}, #cc3333)`,
                                borderRadius: "5px", py: "0.32rem",
                              }}>
                              Initiate audit →
                            </Button>
                          </Box>
                        </motion.div>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </motion.div>
            )}
          </AnimatePresence>

          {/* AI panel */}
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <AiPanel />
            </Grid>
            {/* Audit summary */}
            <Grid item xs={12} md={6}>
              <Box sx={{
                borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`,
                backgroundColor: COLORS.bgCard, backdropFilter: "blur(10px)",
                p: "1.4rem", height: "100%",
              }}>
                <Typography sx={{
                  fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em",
                  color: COLORS.textDim, fontFamily: FONTS.mono,
                  textTransform: "uppercase", mb: "1rem",
                }}>
                  Audit pipeline summary
                </Typography>
                {[
                  { label: "Pending + In Progress", value: stats?.pendingAudits  ?? 0, color: COLORS.amber },
                  { label: "Resolved",              value: stats?.resolvedAudits  ?? 0, color: COLORS.teal  },
                  { label: "ROI recovered",         value: `₹${(stats?.totalRoiPotential ?? 0).toLocaleString("en-IN")}`, color: COLORS.purple },
                ].map(({ label, value, color }) => (
                  <FlexBetween key={label} sx={{
                    py: "0.65rem",
                    borderBottom: `1px solid ${COLORS.glassBorder}`,
                    "&:last-child": { borderBottom: "none" },
                  }}>
                    <Typography sx={{ fontSize: "12px", color: COLORS.textSecondary }}>{label}</Typography>
                    <Typography sx={{ fontSize: "14px", fontWeight: 700, color, fontFamily: FONTS.mono }}>
                      {value}
                    </Typography>
                  </FlexBetween>
                ))}
                <Button fullWidth size="small" onClick={() => navigate("/audits")}
                  sx={{
                    mt: "1rem", fontSize: "11px", textTransform: "none",
                    fontFamily: FONTS.mono, color: COLORS.teal,
                    border: `1px solid ${COLORS.tealBorder}`, borderRadius: "7px",
                    py: "0.45rem", backgroundColor: COLORS.tealDim,
                    "&:hover": { backgroundColor: "rgba(0,255,209,0.1)" },
                  }}>
                  View audit pipeline →
                </Button>
              </Box>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
};

export default Dashboard;