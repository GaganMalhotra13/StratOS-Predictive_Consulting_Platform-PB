import React from "react";
import {
  Box, Grid, Typography, CircularProgress,
} from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
  ReferenceLine,
} from "recharts";
import { motion } from "framer-motion";
import { useGetRecoveryStatsQuery } from "state/api";
import Header        from "components/Header";
import FlexBetween   from "components/FlexBetween";
import PageWrapper from "components/PageWrapper";
import ChartTooltip  from "components/charts/ChartTooltip";
import {
  COLORS, FONTS, HEALTH, MOTION,
} from "theme/constants";

// ── Custom tooltip ────────────────────────────────────────────────────────────
const RecoveryTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <ChartTooltip
      title={label}
      rows={[
        {
          label: "Recovery Velocity",
          value: `+${payload[0]?.value} pts`,
          color: COLORS.teal,
        },
        {
          label: "Effectiveness",
          value: `${payload[1]?.value}/100`,
          color: "#8B5CF6",
        },
      ]}
    />
  );
};

// ── Stat card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, color, index }) => (
  <motion.div
    initial={MOTION.fadeUp.initial}
    animate={MOTION.fadeUp.animate}
    transition={MOTION.stagger(index)}
  >
    <Box sx={{
      p:               "1.2rem",
      borderRadius:    "12px",
      border:          `1px solid ${color}22`,
      backgroundColor: `${color}08`,
      backdropFilter:  "blur(10px)",
    }}>
      <Typography sx={{
        fontSize:      "9px",
        color:         COLORS.textDim,
        fontFamily:    FONTS.mono,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        mb:            "6px",
      }}>
        {label}
      </Typography>
      <Typography sx={{
        fontSize:   "26px",
        fontWeight: 700,
        color,
        fontFamily: FONTS.mono,
        textShadow: `0 0 14px ${color}55`,
        lineHeight: 1,
        mb:         "4px",
      }}>
        {value}
      </Typography>
      {sub && (
        <Typography sx={{
          fontSize: "10px",
          color:    COLORS.textDim,
        }}>
          {sub}
        </Typography>
      )}
    </Box>
  </motion.div>
);

// ── Audit type row ────────────────────────────────────────────────────────────
const AuditTypeRow = ({ title, velocity, effectiveness, index }) => {
  const color = velocity >= 15
    ? COLORS.teal
    : velocity >= 8
    ? COLORS.amber
    : COLORS.red;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={MOTION.stagger(index)}
    >
      <Box sx={{
        py:           "0.75rem",
        borderBottom: `1px solid ${COLORS.glassBorder}`,
        "&:last-child": { borderBottom: "none" },
      }}>
        <FlexBetween mb="6px">
          <Typography sx={{
            fontSize:  "12px",
            fontWeight: 500,
            color:      "#fff",
            maxWidth:  "220px",
            overflow:  "hidden",
            textOverflow: "ellipsis",
            whiteSpace:   "nowrap",
          }}>
            {title}
          </Typography>
          <Box display="flex" gap="10px" alignItems="center">
            <Typography sx={{
              fontSize:      "11px",
              fontWeight:    700,
              color,
              fontFamily:    FONTS.mono,
              textShadow:    `0 0 8px ${color}55`,
            }}>
              +{velocity} pts
            </Typography>
            <Typography sx={{
              fontSize:      "10px",
              color:         "#8B5CF6",
              fontFamily:    FONTS.mono,
            }}>
              {effectiveness}/100
            </Typography>
          </Box>
        </FlexBetween>

        {/* VELOCITY BAR */}
        <Box sx={{
          height:          "3px",
          borderRadius:    "2px",
          backgroundColor: "rgba(255,255,255,0.06)",
          overflow:        "hidden",
        }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, (velocity / 30) * 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: index * 0.05 }}
            style={{
              height:          "100%",
              borderRadius:    "2px",
              backgroundColor: color,
              boxShadow:       `0 0 6px ${color}`,
            }}
          />
        </Box>
      </Box>
    </motion.div>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const RecoveryVelocity = () => {
  const { data: stats = [], isLoading } = useGetRecoveryStatsQuery();

  // Derived metrics
  const avgVelocity = stats.length > 0
    ? Math.round(
        stats.reduce((s, a) => s + (a.recoveryVelocity || 0), 0) / stats.length
      )
    : 0;

  const avgEffectiveness = stats.length > 0
    ? Math.round(
        stats.reduce((s, a) => s + (a.effectivenessScore || 0), 0) / stats.length
      )
    : 0;

  const bestAudit = stats.reduce(
    (best, a) => (a.recoveryVelocity > (best?.recoveryVelocity || 0) ? a : best),
    null
  );

  const totalRoiRecovered = stats.reduce(
    (s, a) => s + (a.roiRecovery || 0), 0
  );

  // Chart data — top 10 by velocity
  const chartData = [...stats]
    .sort((a, b) => (b.recoveryVelocity || 0) - (a.recoveryVelocity || 0))
    .slice(0, 10)
    .map((a) => ({
      name:           a.title?.length > 14
        ? a.title.slice(0, 14) + "…"
        : a.title || "Untitled",
      velocity:       a.recoveryVelocity || 0,
      effectiveness:  a.effectivenessScore || 0,
      priority:       a.priority,
    }));

  return (
    <PageWrapper>
      <Box m="1.5rem 2rem">
      <motion.div
        initial={MOTION.fadeUp.initial}
        animate={MOTION.fadeUp.animate}
        transition={{ duration: 0.4 }}
      >
        <Header
          title="RECOVERY VELOCITY"
          subtitle="Which audit types produce the fastest health score improvements"
        />
      </motion.div>

      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem">
          <CircularProgress sx={{ color: COLORS.teal }} />
        </Box>
      ) : stats.length === 0 ? (
        <Box textAlign="center" mt="5rem">
          <Typography sx={{
            fontSize:      "11px",
            color:         COLORS.textDim,
            fontFamily:    FONTS.mono,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            mb:            "0.5rem",
          }}>
            No resolved audits yet
          </Typography>
          <Typography sx={{
            fontSize: "12px",
            color:    COLORS.textSecondary,
          }}>
            Resolve audits and reassess entities to track recovery velocity
          </Typography>
        </Box>
      ) : (
        <>
          {/* STAT CARDS */}
          <Grid container spacing={2} mt="0.25rem" mb="1.5rem">
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Resolved audits"
                value={stats.length}
                sub="With effectiveness data"
                color={COLORS.teal}
                index={0}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Avg recovery velocity"
                value={`+${avgVelocity}`}
                sub="Health points per resolution"
                color={HEALTH.getColor(avgVelocity + 50)}
                index={1}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Avg effectiveness"
                value={`${avgEffectiveness}`}
                sub="Effectiveness score / 100"
                color="#8B5CF6"
                index={2}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Total ROI recovered"
                value={`₹${(totalRoiRecovered / 100000).toFixed(1)}L`}
                sub="Across all resolutions"
                color={COLORS.amber}
                index={3}
              />
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            {/* VELOCITY BAR CHART */}
            <Grid item xs={12} md={7}>
              <motion.div
                initial={MOTION.fadeUp.initial}
                animate={MOTION.fadeUp.animate}
                transition={{ delay: 0.2, duration: 0.4 }}
              >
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
                    Recovery Velocity per Audit (top 10)
                  </Typography>

                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={chartData}
                      margin={{ top: 5, right: 10, left: -20, bottom: 40 }}
                    >
                      <CartesianGrid
                        strokeDasharray="1 5"
                        stroke="rgba(255,255,255,0.04)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{
                          fontSize:   9,
                          fill:       COLORS.textDim,
                          fontFamily: FONTS.mono,
                        }}
                        axisLine={false}
                        tickLine={false}
                        angle={-35}
                        textAnchor="end"
                        interval={0}
                      />
                      <YAxis
                        tick={{
                          fontSize:   9,
                          fill:       COLORS.textDim,
                          fontFamily: FONTS.mono,
                        }}
                        axisLine={false}
                        tickLine={false}
                        label={{
                          value:    "pts",
                          position: "insideTop",
                          fontSize: 9,
                          fill:     COLORS.textDim,
                          fontFamily: FONTS.mono,
                        }}
                      />
                      <ReferenceLine
                        y={avgVelocity}
                        stroke={COLORS.amber}
                        strokeWidth={1}
                        strokeDasharray="4 3"
                        label={{
                          value:    `avg +${avgVelocity}`,
                          position: "insideTopRight",
                          fontSize: 8,
                          fill:     COLORS.amber,
                          fontFamily: FONTS.mono,
                        }}
                      />
                      <Tooltip
                        content={<RecoveryTooltip />}
                        cursor={{ fill: "rgba(255,255,255,0.03)" }}
                      />
                      <Bar
                        dataKey="velocity"
                        radius={[3, 3, 0, 0]}
                        maxBarSize={36}
                        name="Recovery Velocity"
                      >
                        {chartData.map((entry, i) => (
                          <Cell
                            key={i}
                            fill={
                              entry.velocity >= 15
                                ? COLORS.teal
                                : entry.velocity >= 8
                                ? COLORS.amber
                                : COLORS.red
                            }
                            fillOpacity={0.85}
                            style={{
                              filter: `drop-shadow(0 0 4px ${
                                entry.velocity >= 15
                                  ? COLORS.teal
                                  : entry.velocity >= 8
                                  ? COLORS.amber
                                  : COLORS.red
                              }55)`,
                            }}
                          />
                        ))}
                      </Bar>
                      <Bar
                        dataKey="effectiveness"
                        radius={[3, 3, 0, 0]}
                        maxBarSize={36}
                        fill="#8B5CF6"
                        fillOpacity={0.4}
                        name="Effectiveness"
                      />
                    </BarChart>
                  </ResponsiveContainer>

                  {/* LEGEND */}
                  <Box display="flex" gap="1.5rem" mt="0.5rem">
                    {[
                      { color: COLORS.teal,  label: "High velocity (≥15 pts)" },
                      { color: COLORS.amber, label: "Medium (8-14 pts)" },
                      { color: COLORS.red,   label: "Low (<8 pts)" },
                      { color: "#8B5CF6",    label: "Effectiveness" },
                    ].map(({ color, label }) => (
                      <Box
                        key={label}
                        display="flex"
                        alignItems="center"
                        gap="5px"
                      >
                        <Box sx={{
                          width:           8,
                          height:          8,
                          borderRadius:    "2px",
                          backgroundColor: color,
                          opacity:         0.85,
                        }} />
                        <Typography sx={{
                          fontSize:   "9px",
                          color:      COLORS.textDim,
                          fontFamily: FONTS.mono,
                        }}>
                          {label}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </motion.div>
            </Grid>

            {/* AUDIT LIST */}
            <Grid item xs={12} md={5}>
              <motion.div
                initial={MOTION.fadeUp.initial}
                animate={MOTION.fadeUp.animate}
                transition={{ delay: 0.25, duration: 0.4 }}
                style={{ height: "100%" }}
              >
                <Box sx={{
                  borderRadius:    "12px",
                  border:          `1px solid ${COLORS.glassBorder}`,
                  backgroundColor: COLORS.bgCardAlt,
                  backdropFilter:  "blur(10px)",
                  p:               "1.4rem",
                  height:          "100%",
                  maxHeight:       "440px",
                  overflowY:       "auto",
                }}>
                  <FlexBetween mb="1.2rem">
                    <Typography sx={{
                      fontSize:      "11px",
                      fontWeight:    700,
                      letterSpacing: "0.12em",
                      color:         COLORS.textMuted,
                      fontFamily:    FONTS.mono,
                      textTransform: "uppercase",
                    }}>
                      All resolved audits
                    </Typography>
                    <Typography sx={{
                      fontSize:   "10px",
                      color:      COLORS.textDim,
                      fontFamily: FONTS.mono,
                    }}>
                      {stats.length} total
                    </Typography>
                  </FlexBetween>

                  {[...stats]
                    .sort((a, b) =>
                      (b.recoveryVelocity || 0) - (a.recoveryVelocity || 0)
                    )
                    .map((audit, i) => (
                      <AuditTypeRow
                        key={i}
                        title={audit.title}
                        velocity={audit.recoveryVelocity || 0}
                        effectiveness={audit.effectivenessScore || 0}
                        index={i}
                      />
                    ))}

                  {/* BEST PERFORMER */}
                  {bestAudit && (
                    <Box
                      mt="1rem"
                      sx={{
                        p:               "0.75rem",
                        borderRadius:    "8px",
                        border:          `1px solid ${COLORS.tealBorder}`,
                        backgroundColor: COLORS.tealDim,
                      }}
                    >
                      <Typography sx={{
                        fontSize:      "8px",
                        fontWeight:    600,
                        color:         COLORS.teal,
                        fontFamily:    FONTS.mono,
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        mb:            "3px",
                      }}>
                        ✦ Best performer
                      </Typography>
                      <Typography sx={{
                        fontSize:  "12px",
                        fontWeight: 500,
                        color:     "#fff",
                        mb:        "2px",
                      }}>
                        {bestAudit.title}
                      </Typography>
                      <Typography sx={{
                        fontSize:   "11px",
                        color:      COLORS.teal,
                        fontFamily: FONTS.mono,
                      }}>
                        +{bestAudit.recoveryVelocity} pts recovery · {bestAudit.effectivenessScore}/100 effectiveness
                      </Typography>
                    </Box>
                  )}
                </Box>
              </motion.div>
            </Grid>
          </Grid>
        </>
      )}
    </Box></PageWrapper>
  );
};

export default RecoveryVelocity;