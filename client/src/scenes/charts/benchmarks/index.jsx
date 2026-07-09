import React, { useState } from "react";
import {
  Box, Grid, Typography, Button, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Slider,
} from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
  Cell, CartesianGrid,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import {
  useGetBenchmarksQuery,
  useCreateBenchmarkMutation,
  useDeleteBenchmarkMutation,
  useGetFrameworksQuery,
} from "state/api";
import Header      from "components/Header";
import FlexBetween from "components/FlexBetween";
import PageWrapper from "components/PageWrapper";
import ChartTooltip from "components/charts/ChartTooltip";
import {
  COLORS, FONTS, HEALTH, MOTION,
} from "theme/constants";

// ── Custom bar tooltip ────────────────────────────────────────────────────────
const BenchmarkTooltip = ({ active, payload, label, baseline }) => {
  if (!active || !payload?.length) return null;
  const score     = payload[0].value;
  const deviation = score - baseline;
  const color     = HEALTH.getColor(score);

  return (
    <ChartTooltip
      title={label}
      rows={[
        { label: "Score",     value: score,                           color },
        { label: "Baseline",  value: baseline,                        color: COLORS.textDim },
        { label: "Deviation", value: `${deviation > 0 ? "+" : ""}${deviation}`,
          color: deviation > 0 ? COLORS.teal : COLORS.red },
      ]}
    />
  );
};

// ── Benchmark Card ────────────────────────────────────────────────────────────
const BenchmarkCard = ({ benchmark, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const hasDeviation = benchmark.deviation !== null;
  const devColor     = benchmark.deviation > 0 ? COLORS.teal : COLORS.red;

  // Chart data — entities vs baseline
  const chartData = benchmark.entities.map((e) => ({
    name:      e.name.length > 12
      ? e.name.slice(0, 12) + "…"
      : e.name,
    score:     e.score,
    isCorrupt: e.isCorrupt,
    deviation: e.deviation,
  }));

  return (
    <motion.div
      initial={MOTION.fadeUp.initial}
      animate={MOTION.fadeUp.animate}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.35 }}
    >
      <Box sx={{
        borderRadius:    "12px",
        border:          `1px solid ${COLORS.glassBorder}`,
        backgroundColor: COLORS.bgCard,
        backdropFilter:  "blur(10px)",
        overflow:        "hidden",
      }}>
        {/* ACCENT */}
        <Box sx={{
          height:     "2px",
          background: `linear-gradient(90deg, ${COLORS.teal}, transparent)`,
          opacity:    0.7,
        }} />

        <Box p="1.2rem">
          <FlexBetween mb="0.75rem">
            <Box>
              <Typography sx={{
                fontSize:  "13px",
                fontWeight: 500,
                color:     "#fff",
                mb:        "2px",
              }}>
                {benchmark.category}
              </Typography>
              <Typography sx={{
                fontSize:      "9px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
                letterSpacing: "0.06em",
              }}>
                {benchmark.frameworkType}
                {" · "}
                {benchmark.entityCount} entit{benchmark.entityCount !== 1 ? "ies" : "y"}
              </Typography>
            </Box>

            {/* BASELINE BADGE */}
            <Box sx={{
              px:              "10px",
              py:              "5px",
              borderRadius:    "8px",
              border:          `1px solid ${COLORS.glassBorder}`,
              backgroundColor: COLORS.glassSurface,
              textAlign:       "center",
            }}>
              <Typography sx={{
                fontSize:      "8px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                mb:            "2px",
              }}>
                Baseline
              </Typography>
              <Typography sx={{
                fontSize:   "16px",
                fontWeight: 700,
                color:      COLORS.amber,
                fontFamily: FONTS.mono,
              }}>
                {benchmark.baselineScore}
              </Typography>
            </Box>
          </FlexBetween>

          {/* ORG AVERAGE vs BASELINE */}
          {hasDeviation && (
            <Box
              sx={{
                p:               "0.75rem",
                borderRadius:    "8px",
                border:          `1px solid ${devColor}22`,
                backgroundColor: `${devColor}08`,
                mb:              "0.75rem",
              }}
            >
              <FlexBetween>
                <Box>
                  <Typography sx={{
                    fontSize:      "8px",
                    color:         COLORS.textDim,
                    fontFamily:    FONTS.mono,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    mb:            "3px",
                  }}>
                    Org Average
                  </Typography>
                  <Typography sx={{
                    fontSize:   "20px",
                    fontWeight: 700,
                    color:      HEALTH.getColor(benchmark.currentAvg),
                    fontFamily: FONTS.mono,
                  }}>
                    {benchmark.currentAvg}
                  </Typography>
                </Box>
                <Box textAlign="right">
                  <Typography sx={{
                    fontSize:      "8px",
                    color:         COLORS.textDim,
                    fontFamily:    FONTS.mono,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    mb:            "3px",
                  }}>
                    Deviation
                  </Typography>
                  <Typography sx={{
                    fontSize:   "20px",
                    fontWeight: 700,
                    color:      devColor,
                    fontFamily: FONTS.mono,
                    textShadow: `0 0 10px ${devColor}55`,
                  }}>
                    {benchmark.deviation > 0 ? "+" : ""}
                    {benchmark.deviation}
                  </Typography>
                </Box>
              </FlexBetween>
            </Box>
          )}

          {/* MINI BAR CHART */}
          {chartData.length > 0 && (
            <Box sx={{ height: "120px", mb: "0.75rem" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 5, right: 5, left: -25, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="1 4"
                    stroke="rgba(255,255,255,0.04)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{
                      fontSize:   8,
                      fill:       COLORS.textDim,
                      fontFamily: FONTS.mono,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{
                      fontSize:   8,
                      fill:       COLORS.textDim,
                      fontFamily: FONTS.mono,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ReferenceLine
                    y={benchmark.baselineScore}
                    stroke={COLORS.amber}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    label={{
                      value:    "baseline",
                      position: "insideTopRight",
                      fontSize: 7,
                      fill:     COLORS.amber,
                      fontFamily: FONTS.mono,
                    }}
                  />
                  <Tooltip
                    content={(props) => (
                      <BenchmarkTooltip
                        {...props}
                        baseline={benchmark.baselineScore}
                      />
                    )}
                    cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  />
                  <Bar
                    dataKey="score"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={32}
                  >
                    {chartData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={
                          entry.isCorrupt
                            ? COLORS.red
                            : HEALTH.getColor(entry.score)
                        }
                        fillOpacity={0.85}
                        style={{
                          filter: `drop-shadow(0 0 4px ${
                            entry.isCorrupt
                              ? COLORS.red
                              : HEALTH.getColor(entry.score)
                          }55)`,
                        }}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}

          {/* EMPTY STATE */}
          {chartData.length === 0 && (
            <Box
              sx={{
                height:         "80px",
                display:        "flex",
                alignItems:     "center",
                justifyContent: "center",
                mb:             "0.75rem",
              }}
            >
              <Typography sx={{
                fontSize:      "10px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
                letterSpacing: "0.08em",
              }}>
                NO ENTITIES ASSESSED IN THIS CATEGORY YET
              </Typography>
            </Box>
          )}

          {/* ACTIONS */}
          <FlexBetween>
            {benchmark.description && (
              <Typography sx={{
                fontSize:   "10px",
                color:      COLORS.textDim,
                fontStyle:  "italic",
                flex:       1,
                mr:         "0.5rem",
              }}>
                {benchmark.description}
              </Typography>
            )}
            <Button
              size="small"
              onClick={() => onDelete(benchmark._id)}
              sx={{
                fontSize:      "9px",
                color:         COLORS.red,
                textTransform: "none",
                fontFamily:    FONTS.mono,
                border:        `1px solid ${COLORS.redBorder}`,
                borderRadius:  "5px",
                px:            "8px",
                py:            "2px",
                ml:            "auto",
                "&:hover": { backgroundColor: COLORS.redDim },
              }}
            >
              Delete
            </Button>
          </FlexBetween>
        </Box>
      </Box>
    </motion.div>
  );
};

// ── Create Benchmark Modal ────────────────────────────────────────────────────
const CreateBenchmarkModal = ({ open, onClose, categories, frameworks }) => {
  const [createBenchmark, { isLoading }] = useCreateBenchmarkMutation();
  const [form, setForm] = useState({
    category:      "",
    frameworkType: "",
    baselineScore: 60,
    description:   "",
  });
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!form.category || !form.frameworkType) {
      setError("Category and framework are required.");
      return;
    }
    setError("");
    try {
      await createBenchmark(form).unwrap();
      onClose();
      setForm({
        category: "", frameworkType: "",
        baselineScore: 60, description: "",
      });
    } catch (err) {
      setError(err?.data?.message || "Failed to create benchmark.");
    }
  };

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
    "& input":             { color: "#fff" },
    "& .MuiSelect-select": { color: "#fff" },
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: COLORS.bgCard,
          border:          `1px solid ${COLORS.glassBorder}`,
          borderRadius:    "14px",
          backgroundImage: "none",
        },
      }}
    >
      <DialogTitle>
        <Typography sx={{
          fontSize:      "9px",
          fontWeight:    600,
          letterSpacing: "0.14em",
          color:         COLORS.teal,
          fontFamily:    FONTS.mono,
          textTransform: "uppercase",
          mb:            "3px",
        }}>
          New Benchmark
        </Typography>
        <Typography sx={{
          fontSize:  "15px",
          fontWeight: 500,
          color:     "#fff",
        }}>
          Set sector baseline
        </Typography>
      </DialogTitle>

      <DialogContent>
        {error && (
          <Box sx={{
            mb:              "1rem",
            p:               "0.75rem",
            borderRadius:    "8px",
            backgroundColor: COLORS.redDim,
            border:          `1px solid ${COLORS.redBorder}`,
          }}>
            <Typography sx={{
              fontSize:   "12px",
              color:      COLORS.red,
              fontFamily: FONTS.mono,
            }}>
              {error}
            </Typography>
          </Box>
        )}

        <TextField
          fullWidth select
          label="Entity Category"
          value={form.category}
          onChange={(e) =>
            setForm((p) => ({ ...p, category: e.target.value }))
          }
          margin="normal" size="small" sx={fieldSx}
        >
          {categories.map((c) => (
            <MenuItem key={c} value={c}>{c}</MenuItem>
          ))}
        </TextField>

        <TextField
          fullWidth select
          label="Framework Type"
          value={form.frameworkType}
          onChange={(e) =>
            setForm((p) => ({ ...p, frameworkType: e.target.value }))
          }
          margin="normal" size="small" sx={fieldSx}
        >
          {frameworks.map((f) => (
            <MenuItem key={f.type} value={f.type}>{f.type}</MenuItem>
          ))}
        </TextField>

        <Box mt="1rem">
          <FlexBetween mb="6px">
            <Typography sx={{
              fontSize:      "9px",
              color:         COLORS.textDim,
              fontFamily:    FONTS.mono,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}>
              Baseline Score
            </Typography>
            <Typography sx={{
              fontSize:   "16px",
              fontWeight: 700,
              color:      HEALTH.getColor(form.baselineScore),
              fontFamily: FONTS.mono,
            }}>
              {form.baselineScore}
            </Typography>
          </FlexBetween>
          <Slider
            value={form.baselineScore}
            onChange={(_, v) =>
              setForm((p) => ({ ...p, baselineScore: v }))
            }
            min={0} max={100} step={1}
            sx={{ color: HEALTH.getColor(form.baselineScore) }}
          />
          <Typography sx={{
            fontSize:   "10px",
            color:      COLORS.textDim,
            fontFamily: FONTS.mono,
          }}>
            What is the sector average / expected healthy score?
          </Typography>
        </Box>

        <TextField
          fullWidth
          label="Description (optional)"
          value={form.description}
          onChange={(e) =>
            setForm((p) => ({ ...p, description: e.target.value }))
          }
          margin="normal" size="small" sx={fieldSx}
          placeholder="e.g. Industry average for Q4 2025"
        />
      </DialogContent>

      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button
          onClick={onClose}
          sx={{ color: COLORS.textSecondary, textTransform: "none" }}
        >
          Cancel
        </Button>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button
            onClick={handleSubmit}
            disabled={isLoading}
            sx={{
              background:    `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color:         "#0F1117",
              fontWeight:    700,
              fontSize:      "12px",
              textTransform: "none",
              fontFamily:    FONTS.mono,
              letterSpacing: "0.08em",
              borderRadius:  "8px",
              px:            "1.4rem",
              boxShadow:     `0 0 16px ${COLORS.tealGlow}`,
            }}
          >
            {isLoading
              ? <CircularProgress size={14} sx={{ color: "#0F1117" }} />
              : "SET BASELINE →"
            }
          </Button>
        </motion.div>
      </DialogActions>
    </Dialog>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const Benchmarks = () => {
  const [createOpen, setCreateOpen] = useState(false);

  const { data: benchmarks = [], isLoading } = useGetBenchmarksQuery();
  const { data: frameworkData }              = useGetFrameworksQuery();
  const [deleteBenchmark]                    = useDeleteBenchmarkMutation();

  const frameworks  = frameworkData?.frameworks  || [];
  const categories  = frameworkData?.categories  || [];

  const handleDelete = async (id) => {
    if (window.confirm("Delete this benchmark?")) {
      await deleteBenchmark(id);
    }
  };

  const totalBelow = benchmarks.filter(
    (b) => b.deviation !== null && b.deviation < 0
  ).length;

  const totalAbove = benchmarks.filter(
    (b) => b.deviation !== null && b.deviation >= 0
  ).length;

  return (
    <PageWrapper>
      <Box m="1.5rem 2rem">
      <motion.div
        initial={MOTION.fadeUp.initial}
        animate={MOTION.fadeUp.animate}
        transition={{ duration: 0.4 }}
      >
        <FlexBetween mb="1.2rem">
          <Header
            title="BENCHMARKS"
            subtitle="Sector baselines — compare entity performance against industry standards"
          />
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            <Button
              onClick={() => setCreateOpen(true)}
              sx={{
                background:    `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                color:         "#0F1117",
                fontWeight:    700,
                fontSize:      "11px",
                px:            "1.2rem",
                py:            "0.5rem",
                borderRadius:  "8px",
                textTransform: "none",
                fontFamily:    FONTS.mono,
                letterSpacing: "0.08em",
                boxShadow:     `0 0 20px ${COLORS.tealGlow}`,
              }}
            >
              + SET BASELINE
            </Button>
          </motion.div>
        </FlexBetween>
      </motion.div>

      {/* SUMMARY PILLS */}
      <Box display="flex" gap="1rem" mb="1.5rem" flexWrap="wrap">
        {[
          {
            label: "Benchmarks set",
            value: benchmarks.length,
            color: COLORS.teal,
          },
          {
            label: "Categories above baseline",
            value: totalAbove,
            color: COLORS.teal,
          },
          {
            label: "Categories below baseline",
            value: totalBelow,
            color: COLORS.red,
          },
        ].map(({ label, value, color }, i) => (
          <motion.div
            key={label}
            initial={MOTION.fadeUp.initial}
            animate={MOTION.fadeUp.animate}
            transition={MOTION.stagger(i)}
          >
            <Box sx={{
              px:              "1.2rem",
              py:              "0.75rem",
              borderRadius:    "8px",
              border:          `1px solid ${color}22`,
              backgroundColor: `${color}08`,
              minWidth:        "160px",
            }}>
              <Typography sx={{
                fontSize:      "9px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                mb:            "4px",
              }}>
                {label}
              </Typography>
              <Typography sx={{
                fontSize:   "22px",
                fontWeight: 700,
                color,
                fontFamily: FONTS.mono,
                textShadow: `0 0 10px ${color}55`,
              }}>
                {value}
              </Typography>
            </Box>
          </motion.div>
        ))}
      </Box>

      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem">
          <CircularProgress sx={{ color: COLORS.teal }} />
        </Box>
      ) : benchmarks.length === 0 ? (
        <Box textAlign="center" mt="5rem">
          <Typography sx={{
            fontSize:      "11px",
            color:         COLORS.textDim,
            fontFamily:    FONTS.mono,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            mb:            "0.5rem",
          }}>
            No benchmarks set
          </Typography>
          <Typography sx={{
            fontSize: "12px",
            color:    COLORS.textSecondary,
          }}>
            Set a sector baseline to compare entity performance
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {benchmarks.map((b, i) => (
            <Grid item xs={12} sm={6} md={4} key={b._id}>
              <BenchmarkCard
                benchmark={b}
                onDelete={handleDelete}
              />
            </Grid>
          ))}
        </Grid>
      )}

      <CreateBenchmarkModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        categories={categories}
        frameworks={frameworks}
      />
    </Box></PageWrapper>
  );
};

export default Benchmarks;