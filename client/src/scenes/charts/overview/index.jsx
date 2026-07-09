import React, { useState, useMemo } from "react";
import {
  Box, Grid, Typography, Button, CircularProgress,
} from "@mui/material";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine,
  ReferenceArea, Dot,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import {
  useGetAssessmentsQuery,
  useGetAssessmentHistoryQuery,
} from "state/api";
import Header from "components/Header";
import FlexBetween from "components/FlexBetween";
import PageWrapper from "components/PageWrapper";
import ChartTooltip from "components/charts/ChartTooltip";
import ChartContainer from "components/charts/ChartContainer";
import { COLORS, FONTS, HEALTH, MOTION } from "theme/constants";

const ENTITY_COLORS = [
  COLORS.teal,
  "#8B5CF6",
  "#FFB020",
  "#3B82F6",
];

// ── Custom dot for active point ───────────────────────────────────────────────
const GlowDot = (props) => {
  const { cx, cy, stroke } = props;
  return (
    <circle
      cx={cx} cy={cy} r={4}
      fill={stroke}
      stroke="#0F1117"
      strokeWidth={2}
      style={{ filter: `drop-shadow(0 0 6px ${stroke})` }}
    />
  );
};

// ── Single entity history hook wrapper ────────────────────────────────────────
const EntityHistoryLine = ({ nodeId, color, dataKey }) => {
  const { data: history = [] } = useGetAssessmentHistoryQuery(nodeId);
  return null; // data fetched, used by parent
};

// ── Custom tooltip ────────────────────────────────────────────────────────────
const OverviewTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <ChartTooltip
      title={label}
      rows={payload.map((p) => ({
        label: p.name,
        value: p.value,
        color: p.color,
      }))}
    />
  );
};

// ── Projection calculator (linear regression on last 3 pts) ──────────────────
const buildProjection = (history, steps = 4) => {
  if (!history || history.length < 2) return [];
  const last = history.slice(-3);
  const n = last.length;
  const xMean = (n - 1) / 2;
  const yMean = last.reduce((s, h) => s + h.healthScore, 0) / n;
  let num = 0, den = 0;
  last.forEach((h, i) => {
    num += (i - xMean) * (h.healthScore - yMean);
    den += (i - xMean) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;

  return Array.from({ length: steps }, (_, i) => ({
    date: `P+${i + 1}`,
    projected: Math.max(0, Math.min(100,
      Math.round(intercept + slope * (n + i))
    )),
    isDotted: true,
  }));
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const HealthOverview = () => {
  const { data: nodes = [], isLoading } = useGetAssessmentsQuery();
  const [selected, setSelected] = useState([]);
  const [histories, setHistories] = useState({});

  // Fetch history for each selected entity
  const fetchHistory = async (nodeId) => {
    if (histories[nodeId]) return;
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}/api/assessments/${nodeId}/history`
      );
      const data = await res.json();
      setHistories((prev) => ({ ...prev, [nodeId]: data }));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleEntity = (nodeId) => {
    if (selected.includes(nodeId)) {
      setSelected((s) => s.filter((id) => id !== nodeId));
    } else {
      if (selected.length >= 4) return;
      setSelected((s) => [...s, nodeId]);
      fetchHistory(nodeId);
    }
  };

  // Build combined chart data
  const chartData = useMemo(() => {
    if (selected.length === 0) return [];
    const allDates = new Set();
    selected.forEach((id) => {
      (histories[id] || []).forEach((h) => {
        allDates.add(
          new Date(h.recordedAt).toLocaleDateString("en-IN", {
            day: "2-digit", month: "short",
          })
        );
      });
    });

    const sorted = [...allDates].sort(
      (a, b) => new Date(a) - new Date(b)
    );

    return sorted.map((date) => {
      const point = { date };
      selected.forEach((id) => {
        const h = (histories[id] || []).find(
          (x) => new Date(x.recordedAt).toLocaleDateString("en-IN", {
            day: "2-digit", month: "short",
          }) === date
        );
        if (h) point[id] = h.healthScore;
      });
      return point;
    });
  }, [selected, histories]);

  // Build projection data (first selected entity only for clarity)
  const projectionData = useMemo(() => {
    if (selected.length === 0 || !histories[selected[0]]) return [];
    const hist = histories[selected[0]];
    const proj = buildProjection(hist);
    if (!proj.length) return [];
    const lastDate = chartData[chartData.length - 1]?.date || "";
    return [
      { date: lastDate, projected: hist[hist.length - 1]?.healthScore },
      ...proj,
    ];
  }, [selected, histories, chartData]);

  const getNodeById = (id) => nodes.find((n) => n._id === id);

  return (
    <PageWrapper>
      <Box m="1.5rem 2rem">
      <Header
        title="HEALTH OVERVIEW"
        subtitle="Entity health trajectories with predictive projection"
      />

      {/* ENTITY SELECTOR */}
      <Box mt="1rem" mb="1.5rem">
        <Typography sx={{
          fontSize: "9px",
          fontWeight: 700,
          letterSpacing: "0.14em",
          color: COLORS.textDim,
          fontFamily: FONTS.mono,
          textTransform: "uppercase",
          mb: "0.75rem",
        }}>
          Select Entities (max 4)
        </Typography>

        {isLoading ? (
          <CircularProgress size={16} sx={{ color: COLORS.teal }} />
        ) : (
          <Box display="flex" gap="0.5rem" flexWrap="wrap">
            {nodes.map((node, i) => {
              const isActive = selected.includes(node._id);
              const color = ENTITY_COLORS[selected.indexOf(node._id)] || COLORS.textMuted;
              return (
                <motion.div
                  key={node._id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Box
                    onClick={() => toggleEntity(node._id)}
                    sx={{
                      px: "12px", py: "6px",
                      borderRadius: "8px",
                      border: isActive
                        ? `1px solid ${color}66`
                        : `1px solid ${COLORS.glassBorder}`,
                      backgroundColor: isActive
                        ? `${color}11`
                        : COLORS.glassSurface,
                      cursor: "pointer",
                      transition: "all 0.2s",
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                    }}
                  >
                    <Box sx={{
                      width: 8, height: 8,
                      borderRadius: "50%",
                      backgroundColor: isActive ? color : COLORS.textDim,
                      boxShadow: isActive ? `0 0 6px ${color}` : "none",
                      transition: "all 0.2s",
                      flexShrink: 0,
                    }} />
                    <Typography sx={{
                      fontSize: "12px",
                      color: isActive ? "#fff" : COLORS.textSecondary,
                      fontWeight: isActive ? 500 : 400,
                      transition: "color 0.2s",
                    }}>
                      {node.targetEntity}
                    </Typography>
                    {node.isCorruptFlag && (
                      <Box sx={{
                        width: 6, height: 6,
                        borderRadius: "50%",
                        backgroundColor: COLORS.red,
                        boxShadow: `0 0 4px ${COLORS.red}`,
                        flexShrink: 0,
                      }} />
                    )}
                  </Box>
                </motion.div>
              );
            })}
          </Box>
        )}
      </Box>

      {/* MAIN CHART */}
      <ChartContainer
        title="Health Trajectory"
        subtitle={selected.length === 0
          ? "Select entities above to begin"
          : `${selected.length} entit${selected.length > 1 ? "ies" : "y"} overlaid`
        }
        badge="LIVE DATA"
        height={380}
      >
        {selected.length === 0 ? (
          <Box display="flex" alignItems="center"
            justifyContent="center" height="100%">
            <Typography sx={{
              fontSize: "12px",
              color: COLORS.textDim,
              fontFamily: FONTS.mono,
              letterSpacing: "0.08em",
            }}>
              NO ENTITIES SELECTED
            </Typography>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              margin={{ top: 10, right: 20, left: -20, bottom: 0 }}
            >
              {/* DANGER ZONE */}
              <ReferenceArea
                y1={0} y2={40}
                fill={COLORS.redDim}
                fillOpacity={0.5}
              />

              {/* WATCH ZONE */}
              <ReferenceArea
                y1={40} y2={70}
                fill={COLORS.amberDim}
                fillOpacity={0.3}
              />

              {/* THRESHOLD LINES */}
              <ReferenceLine
                y={40}
                stroke={COLORS.red}
                strokeWidth={1}
                strokeDasharray="4 4"
                label={{
                  value: "CRITICAL",
                  position: "insideTopLeft",
                  fontSize: 9,
                  fill: COLORS.red,
                  fontFamily: FONTS.mono,
                }}
              />
              <ReferenceLine
                y={70}
                stroke={COLORS.amber}
                strokeWidth={1}
                strokeDasharray="4 4"
                label={{
                  value: "WATCH",
                  position: "insideTopLeft",
                  fontSize: 9,
                  fill: COLORS.amber,
                  fontFamily: FONTS.mono,
                }}
              />

              <CartesianGrid
                strokeDasharray="1 5"
                stroke="rgba(255,255,255,0.04)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                data={[...chartData, ...projectionData]}
                type="category"
                allowDuplicatedCategory={false}
                tick={{
                  fontSize: 9,
                  fill: "rgba(255,255,255,0.2)",
                  fontFamily: FONTS.mono,
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{
                  fontSize: 9,
                  fill: "rgba(255,255,255,0.2)",
                  fontFamily: FONTS.mono,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<OverviewTooltip />} />

              {/* ENTITY LINES */}
              {selected.map((id, i) => {
                const node = getNodeById(id);
                return (
                  <Line
                    key={id}
                    data={chartData}
                    type="monotone"
                    dataKey={id}
                    name={node?.targetEntity || id}
                    stroke={ENTITY_COLORS[i]}
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={<GlowDot />}
                    style={{
                      filter: `drop-shadow(0 0 4px ${ENTITY_COLORS[i]}66)`,
                    }}
                  />
                );
              })}

              {/* PROJECTION LINE */}
              {projectionData.length > 1 && (
                <Line
                  data={projectionData}
                  type="monotone"
                  dataKey="projected"
                  name="Projection"
                  stroke={COLORS.red}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  dot={false}
                  activeDot={false}
                  style={{
                    filter: `drop-shadow(0 0 6px ${COLORS.redGlow})`,
                  }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartContainer>

      {/* LEGEND */}
      {selected.length > 0 && (
        <Box display="flex" gap="1.5rem" mt="1rem" flexWrap="wrap">
          {selected.map((id, i) => {
            const node = getNodeById(id);
            return (
              <Box key={id} display="flex" alignItems="center" gap="6px">
                <Box sx={{
                  width: 20, height: 2,
                  backgroundColor: ENTITY_COLORS[i],
                  boxShadow: `0 0 6px ${ENTITY_COLORS[i]}`,
                  borderRadius: "1px",
                }} />
                <Typography sx={{
                  fontSize: "11px",
                  color: COLORS.textSecondary,
                }}>
                  {node?.targetEntity}
                </Typography>
              </Box>
            );
          })}
          {projectionData.length > 1 && (
            <Box display="flex" alignItems="center" gap="6px">
              <Box sx={{
                width: 20, height: 2,
                background: `repeating-linear-gradient(to right, ${COLORS.red} 0, ${COLORS.red} 4px, transparent 4px, transparent 8px)`,
                boxShadow: `0 0 6px ${COLORS.redGlow}`,
              }} />
              <Typography sx={{
                fontSize: "11px",
                color: COLORS.textSecondary,
              }}>
                Projection ({selected.length > 0 && getNodeById(selected[0])?.targetEntity})
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </Box></PageWrapper>
  );
};

export default HealthOverview;