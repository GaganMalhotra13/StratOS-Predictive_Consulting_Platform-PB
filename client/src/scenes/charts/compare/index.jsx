import React, { useState, useMemo } from "react";
import {
  Box, Grid, Typography, Button,
  CircularProgress, MenuItem, TextField,
} from "@mui/material";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
  ReferenceLine, Legend,
  RadarChart, PolarGrid, PolarAngleAxis,
  Radar, PolarRadiusAxis,
} from "recharts";
import { motion } from "framer-motion";
import {
  useGetAssessmentsQuery,
  useGetAssessmentHistoryQuery,
} from "state/api";
import Header        from "components/Header";
import FlexBetween   from "components/FlexBetween";
import CorruptionChip from "components/CorruptionChip";
import PageWrapper from "components/PageWrapper";
import HealthScoreBar from "components/HealthScoreBar";
import ChartTooltip  from "components/charts/ChartTooltip";
import {
  COLORS, FONTS, HEALTH, MOTION,
} from "theme/constants";

const ENTITY_A_COLOR = COLORS.teal;
const ENTITY_B_COLOR = "#8B5CF6";

// ── Custom line tooltip ───────────────────────────────────────────────────────
const LineTooltip = ({ active, payload, label }) => {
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

// ── Metric row ────────────────────────────────────────────────────────────────
const MetricRow = ({ label, valueA, valueB, higherIsBetter = true }) => {
  const aWins = higherIsBetter ? valueA > valueB : valueA < valueB;
  const bWins = higherIsBetter ? valueB > valueA : valueB < valueA;

  return (
    <Box sx={{
      display:      "grid",
      gridTemplateColumns: "1fr 80px 1fr",
      gap:          "0.5rem",
      alignItems:   "center",
      py:           "0.6rem",
      borderBottom: `1px solid ${COLORS.glassBorder}`,
      "&:last-child": { borderBottom: "none" },
    }}>
      <Box sx={{
        p:               "0.4rem 0.75rem",
        borderRadius:    "6px",
        backgroundColor: aWins ? `${ENTITY_A_COLOR}11` : "transparent",
        border:          aWins
          ? `1px solid ${ENTITY_A_COLOR}33`
          : "1px solid transparent",
        textAlign:       "right",
      }}>
        <Typography sx={{
          fontSize:   "13px",
          fontWeight: aWins ? 700 : 400,
          color:      aWins ? ENTITY_A_COLOR : COLORS.textSecondary,
          fontFamily: FONTS.mono,
        }}>
          {typeof valueA === "number"
            ? valueA
            : valueA || "—"}
        </Typography>
      </Box>

      <Typography sx={{
        fontSize:      "9px",
        color:         COLORS.textDim,
        fontFamily:    FONTS.mono,
        letterSpacing: "0.08em",
        textAlign:     "center",
        textTransform: "uppercase",
      }}>
        {label}
      </Typography>

      <Box sx={{
        p:               "0.4rem 0.75rem",
        borderRadius:    "6px",
        backgroundColor: bWins ? `${ENTITY_B_COLOR}11` : "transparent",
        border:          bWins
          ? `1px solid ${ENTITY_B_COLOR}33`
          : "1px solid transparent",
      }}>
        <Typography sx={{
          fontSize:   "13px",
          fontWeight: bWins ? 700 : 400,
          color:      bWins ? ENTITY_B_COLOR : COLORS.textSecondary,
          fontFamily: FONTS.mono,
        }}>
          {typeof valueB === "number"
            ? valueB
            : valueB || "—"}
        </Typography>
      </Box>
    </Box>
  );
};

// ── History fetcher wrapper ───────────────────────────────────────────────────
// Conditional RTK query — only fires when nodeId is set
const useNodeHistory = (nodeId) => {
  const { data } = useGetAssessmentHistoryQuery(nodeId, {
    skip: !nodeId,
  });
  return data?.history || [];
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const CompareEntities = () => {
  const [nodeAId, setNodeAId] = useState("");
  const [nodeBId, setNodeBId] = useState("");

  const { data: nodes = [], isLoading } = useGetAssessmentsQuery();

  const historyA = useNodeHistory(nodeAId);
  const historyB = useNodeHistory(nodeBId);

  const nodeA = nodes.find((n) => n._id === nodeAId);
  const nodeB = nodes.find((n) => n._id === nodeBId);

  // Merged timeline for line chart
  const lineData = useMemo(() => {
    const allDates = new Set([
      ...historyA.map((h) =>
        new Date(h.recordedAt).toLocaleDateString("en-IN", {
          day: "2-digit", month: "short",
        })
      ),
      ...historyB.map((h) =>
        new Date(h.recordedAt).toLocaleDateString("en-IN", {
          day: "2-digit", month: "short",
        })
      ),
    ]);

    return [...allDates].map((date) => {
      const hA = historyA.find(
        (h) => new Date(h.recordedAt).toLocaleDateString("en-IN", {
          day: "2-digit", month: "short",
        }) === date
      );
      const hB = historyB.find(
        (h) => new Date(h.recordedAt).toLocaleDateString("en-IN", {
          day: "2-digit", month: "short",
        }) === date
      );
      return {
        date,
        ...(hA && { [nodeAId]: hA.healthScore }),
        ...(hB && { [nodeBId]: hB.healthScore }),
      };
    });
  }, [historyA, historyB, nodeAId, nodeBId]);

  // Radar chart — dimensions comparison
  const radarData = useMemo(() => {
    if (!nodeA?.dimensions?.length && !nodeB?.dimensions?.length) return [];

    const allDims = new Map();

    nodeA?.dimensions?.forEach((d) => allDims.set(d.name, { name: d.name }));
    nodeB?.dimensions?.forEach((d) => {
      if (!allDims.has(d.name)) allDims.set(d.name, { name: d.name });
    });

    return [...allDims.values()].map(({ name }) => ({
      dimension: name.length > 10 ? name.slice(0, 10) + "…" : name,
      A:  nodeA?.dimensions?.find((d) => d.name === name)?.score || 0,
      B:  nodeB?.dimensions?.find((d) => d.name === name)?.score || 0,
    }));
  }, [nodeA, nodeB]);

  const canCompare = nodeAId && nodeBId && nodeAId !== nodeBId;

  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      backgroundColor: "rgba(0,0,0,0.3)",
      borderRadius:    "8px",
      fontSize:        "13px",
      color:           "#fff",
      "& fieldset": { borderColor: COLORS.glassBorder },
      "&:hover fieldset": { borderColor: COLORS.glassBorderHover },
      "&.Mui-focused fieldset": {
        borderColor: COLORS.teal,
        boxShadow:   `0 0 0 3px ${COLORS.tealDim}`,
      },
    },
    "& .MuiInputLabel-root": { color: COLORS.textMuted, fontSize: "12px" },
    "& .MuiInputLabel-root.Mui-focused": { color: COLORS.teal },
    "& .MuiSelect-select": { color: "#fff" },
  };

  return (
    <PageWrapper>
      <Box m="1.5rem 2rem">
      <motion.div
        initial={MOTION.fadeUp.initial}
        animate={MOTION.fadeUp.animate}
        transition={{ duration: 0.4 }}
      >
        <Header
          title="COMPARE ENTITIES"
          subtitle="Overlay health trajectories and dimension analysis side by side"
        />
      </motion.div>

      {/* ENTITY SELECTORS */}
      <Grid container spacing={2} mt="0.25rem" mb="1.5rem">
        <Grid item xs={12} sm={6}>
          <Box sx={{
            p:               "1rem",
            borderRadius:    "10px",
            border:          `1px solid ${ENTITY_A_COLOR}33`,
            backgroundColor: `${ENTITY_A_COLOR}08`,
          }}>
            <Typography sx={{
              fontSize:      "9px",
              fontWeight:    600,
              letterSpacing: "0.12em",
              color:         ENTITY_A_COLOR,
              fontFamily:    FONTS.mono,
              textTransform: "uppercase",
              mb:            "0.75rem",
            }}>
              Entity A
            </Typography>
            <TextField
              fullWidth select
              label="Select Entity A"
              value={nodeAId}
              onChange={(e) => setNodeAId(e.target.value)}
              size="small"
              sx={fieldSx}
            >
              {nodes
                .filter((n) => n._id !== nodeBId)
                .map((n) => (
                  <MenuItem key={n._id} value={n._id}>
                    <Box display="flex" alignItems="center" gap="8px">
                      <Box sx={{
                        width:           6,
                        height:          6,
                        borderRadius:    "50%",
                        backgroundColor: n.isCorruptFlag
                          ? COLORS.red
                          : COLORS.teal,
                        flexShrink: 0,
                      }} />
                      {n.targetEntity}
                      <span style={{
                        fontSize:  "10px",
                        color:     COLORS.textDim,
                        fontFamily: FONTS.mono,
                      }}>
                        {n.frameworkType} · {n.healthScore}
                      </span>
                    </Box>
                  </MenuItem>
                ))}
            </TextField>
            {nodeA && (
              <Box mt="0.75rem">
                <HealthScoreBar score={nodeA.healthScore} />
              </Box>
            )}
          </Box>
        </Grid>

        <Grid item xs={12} sm={6}>
          <Box sx={{
            p:               "1rem",
            borderRadius:    "10px",
            border:          `1px solid ${ENTITY_B_COLOR}33`,
            backgroundColor: `${ENTITY_B_COLOR}08`,
          }}>
            <Typography sx={{
              fontSize:      "9px",
              fontWeight:    600,
              letterSpacing: "0.12em",
              color:         ENTITY_B_COLOR,
              fontFamily:    FONTS.mono,
              textTransform: "uppercase",
              mb:            "0.75rem",
            }}>
              Entity B
            </Typography>
            <TextField
              fullWidth select
              label="Select Entity B"
              value={nodeBId}
              onChange={(e) => setNodeBId(e.target.value)}
              size="small"
              sx={fieldSx}
            >
              {nodes
                .filter((n) => n._id !== nodeAId)
                .map((n) => (
                  <MenuItem key={n._id} value={n._id}>
                    <Box display="flex" alignItems="center" gap="8px">
                      <Box sx={{
                        width:           6,
                        height:          6,
                        borderRadius:    "50%",
                        backgroundColor: n.isCorruptFlag
                          ? COLORS.red
                          : COLORS.teal,
                        flexShrink: 0,
                      }} />
                      {n.targetEntity}
                      <span style={{
                        fontSize:  "10px",
                        color:     COLORS.textDim,
                        fontFamily: FONTS.mono,
                      }}>
                        {n.frameworkType} · {n.healthScore}
                      </span>
                    </Box>
                  </MenuItem>
                ))}
            </TextField>
            {nodeB && (
              <Box mt="0.75rem">
                <HealthScoreBar score={nodeB.healthScore} />
              </Box>
            )}
          </Box>
        </Grid>
      </Grid>

      {!canCompare ? (
        <Box textAlign="center" mt="4rem">
          <Typography sx={{
            fontSize:      "11px",
            color:         COLORS.textDim,
            fontFamily:    FONTS.mono,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}>
            Select two different entities to begin comparison
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={2}>

          {/* HEALTH TRAJECTORY CHART */}
          <Grid item xs={12}>
            <Box sx={{
              borderRadius:    "12px",
              border:          `1px solid ${COLORS.glassBorder}`,
              backgroundColor: COLORS.bgCardAlt,
              backdropFilter:  "blur(10px)",
              p:               "1.4rem",
            }}>
              <Typography sx={{
                fontSize:      "11px",
                fontWeight:    700,
                letterSpacing: "0.12em",
                color:         COLORS.textMuted,
                fontFamily:    FONTS.mono,
                textTransform: "uppercase",
                mb:            "1.2rem",
              }}>
                Health Trajectory Overlay
              </Typography>

              {lineData.length === 0 ? (
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  height="200px"
                >
                  <Typography sx={{
                    fontSize:      "11px",
                    color:         COLORS.textDim,
                    fontFamily:    FONTS.mono,
                    letterSpacing: "0.08em",
                  }}>
                    NO HISTORY DATA FOR SELECTED ENTITIES
                  </Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={lineData}
                    margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="1 5"
                      stroke="rgba(255,255,255,0.04)"
                      vertical={false}
                    />
                    <ReferenceLine
                      y={40}
                      stroke={COLORS.red}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                      label={{
                        value:    "CRITICAL",
                        position: "insideTopLeft",
                        fontSize: 8,
                        fill:     COLORS.red,
                        fontFamily: FONTS.mono,
                      }}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{
                        fontSize:   9,
                        fill:       COLORS.textDim,
                        fontFamily: FONTS.mono,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{
                        fontSize:   9,
                        fill:       COLORS.textDim,
                        fontFamily: FONTS.mono,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<LineTooltip />} />
                    {nodeAId && (
                      <Line
                        type="monotone"
                        dataKey={nodeAId}
                        name={nodeA?.targetEntity || "Entity A"}
                        stroke={ENTITY_A_COLOR}
                        strokeWidth={2}
                        dot={false}
                        activeDot={{
                          r: 4,
                          fill:        ENTITY_A_COLOR,
                          stroke:      "#0F1117",
                          strokeWidth: 2,
                        }}
                        style={{
                          filter: `drop-shadow(0 0 4px ${ENTITY_A_COLOR}66)`,
                        }}
                        connectNulls
                      />
                    )}
                    {nodeBId && (
                      <Line
                        type="monotone"
                        dataKey={nodeBId}
                        name={nodeB?.targetEntity || "Entity B"}
                        stroke={ENTITY_B_COLOR}
                        strokeWidth={2}
                        dot={false}
                        activeDot={{
                          r: 4,
                          fill:        ENTITY_B_COLOR,
                          stroke:      "#0F1117",
                          strokeWidth: 2,
                        }}
                        style={{
                          filter: `drop-shadow(0 0 4px ${ENTITY_B_COLOR}66)`,
                        }}
                        connectNulls
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              )}

              {/* LEGEND */}
              <Box display="flex" gap="1.5rem" mt="0.75rem">
                {[
                  { entity: nodeA, color: ENTITY_A_COLOR, label: "Entity A" },
                  { entity: nodeB, color: ENTITY_B_COLOR, label: "Entity B" },
                ].map(({ entity, color, label }) => (
                  <Box
                    key={label}
                    display="flex"
                    alignItems="center"
                    gap="6px"
                  >
                    <Box sx={{
                      width:        20,
                      height:       2,
                      backgroundColor: color,
                      boxShadow:    `0 0 6px ${color}`,
                      borderRadius: "1px",
                    }} />
                    <Typography sx={{
                      fontSize: "11px",
                      color:    COLORS.textSecondary,
                    }}>
                      {entity?.targetEntity || label}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Grid>

          {/* RADAR CHART */}
          {radarData.length > 0 && (
            <Grid item xs={12} md={6}>
              <Box sx={{
                borderRadius:    "12px",
                border:          `1px solid ${COLORS.glassBorder}`,
                backgroundColor: COLORS.bgCardAlt,
                backdropFilter:  "blur(10px)",
                p:               "1.4rem",
              }}>
                <Typography sx={{
                  fontSize:      "11px",
                  fontWeight:    700,
                  letterSpacing: "0.12em",
                  color:         COLORS.textMuted,
                  fontFamily:    FONTS.mono,
                  textTransform: "uppercase",
                  mb:            "1rem",
                }}>
                  Dimension Radar
                </Typography>
                <ResponsiveContainer width="100%" height={260}>
                  <RadarChart data={radarData}>
                    <PolarGrid
                      stroke="rgba(255,255,255,0.06)"
                      gridType="polygon"
                    />
                    <PolarAngleAxis
                      dataKey="dimension"
                      tick={{
                        fontSize:   9,
                        fill:       COLORS.textDim,
                        fontFamily: FONTS.mono,
                      }}
                    />
                    <PolarRadiusAxis
                      angle={90}
                      domain={[0, 100]}
                      tick={{
                        fontSize:   8,
                        fill:       COLORS.textDim,
                        fontFamily: FONTS.mono,
                      }}
                      axisLine={false}
                    />
                    <Radar
                      name={nodeA?.targetEntity || "A"}
                      dataKey="A"
                      stroke={ENTITY_A_COLOR}
                      fill={ENTITY_A_COLOR}
                      fillOpacity={0.15}
                      strokeWidth={1.5}
                    />
                    <Radar
                      name={nodeB?.targetEntity || "B"}
                      dataKey="B"
                      stroke={ENTITY_B_COLOR}
                      fill={ENTITY_B_COLOR}
                      fillOpacity={0.15}
                      strokeWidth={1.5}
                    />
                    <Tooltip content={<LineTooltip />} />
                  </RadarChart>
                </ResponsiveContainer>
              </Box>
            </Grid>
          )}

          {/* METRIC COMPARISON TABLE */}
          <Grid item xs={12} md={radarData.length > 0 ? 6 : 12}>
            <Box sx={{
              borderRadius:    "12px",
              border:          `1px solid ${COLORS.glassBorder}`,
              backgroundColor: COLORS.bgCardAlt,
              backdropFilter:  "blur(10px)",
              p:               "1.4rem",
              height:          "100%",
            }}>
              <Typography sx={{
                fontSize:      "11px",
                fontWeight:    700,
                letterSpacing: "0.12em",
                color:         COLORS.textMuted,
                fontFamily:    FONTS.mono,
                textTransform: "uppercase",
                mb:            "1rem",
              }}>
                Head to Head
              </Typography>

              {/* COLUMN HEADERS */}
              <Box sx={{
                display:             "grid",
                gridTemplateColumns: "1fr 80px 1fr",
                gap:                 "0.5rem",
                mb:                  "0.5rem",
                pb:                  "0.5rem",
                borderBottom:        `1px solid ${COLORS.glassBorder}`,
              }}>
                <Typography sx={{
                  fontSize:   "11px",
                  fontWeight: 600,
                  color:      ENTITY_A_COLOR,
                  fontFamily: FONTS.mono,
                  textAlign:  "right",
                }}>
                  {nodeA?.targetEntity?.slice(0, 12) || "Entity A"}
                </Typography>
                <Box />
                <Typography sx={{
                  fontSize:   "11px",
                  fontWeight: 600,
                  color:      ENTITY_B_COLOR,
                  fontFamily: FONTS.mono,
                }}>
                  {nodeB?.targetEntity?.slice(0, 12) || "Entity B"}
                </Typography>
              </Box>

              <MetricRow
                label="Health"
                valueA={nodeA?.healthScore}
                valueB={nodeB?.healthScore}
              />
              <MetricRow
                label="Urgency"
                valueA={nodeA?.urgencyScore}
                valueB={nodeB?.urgencyScore}
                higherIsBetter={false}
              />
              <MetricRow
                label="Impact"
                valueA={nodeA?.impactScore}
                valueB={nodeB?.impactScore}
                higherIsBetter={false}
              />
              <MetricRow
                label="vs BM"
                valueA={nodeA?.benchmarkDeviation !== 0
                  ? `${nodeA?.benchmarkDeviation > 0 ? "+" : ""}${nodeA?.benchmarkDeviation}`
                  : "—"
                }
                valueB={nodeB?.benchmarkDeviation !== 0
                  ? `${nodeB?.benchmarkDeviation > 0 ? "+" : ""}${nodeB?.benchmarkDeviation}`
                  : "—"
                }
              />
              <MetricRow
                label="Loss"
                valueA={nodeA?.extrapolatedLoss > 0
                  ? `₹${(nodeA.extrapolatedLoss / 1000).toFixed(0)}K`
                  : "None"
                }
                valueB={nodeB?.extrapolatedLoss > 0
                  ? `₹${(nodeB.extrapolatedLoss / 1000).toFixed(0)}K`
                  : "None"
                }
                higherIsBetter={false}
              />
              <MetricRow
                label="Framework"
                valueA={nodeA?.frameworkType}
                valueB={nodeB?.frameworkType}
              />

              {/* CORRUPTION STATUS */}
              <Box sx={{
                display:             "grid",
                gridTemplateColumns: "1fr 80px 1fr",
                gap:                 "0.5rem",
                alignItems:          "center",
                pt:                  "0.6rem",
              }}>
                <Box textAlign="right">
                  <CorruptionChip isCorrupt={nodeA?.isCorruptFlag} />
                </Box>
                <Typography sx={{
                  fontSize:      "9px",
                  color:         COLORS.textDim,
                  fontFamily:    FONTS.mono,
                  letterSpacing: "0.08em",
                  textAlign:     "center",
                  textTransform: "uppercase",
                }}>
                  Status
                </Typography>
                <Box>
                  <CorruptionChip isCorrupt={nodeB?.isCorruptFlag} />
                </Box>
              </Box>
            </Box>
          </Grid>
        </Grid>
      )}
    </Box></PageWrapper>
  );
};

export default CompareEntities;