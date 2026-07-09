import React, { useState } from "react";
import {
  Box, Typography, Button, CircularProgress,
  Drawer, Divider,
} from "@mui/material";
import {
  ScatterChart, Scatter, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Cell,
  ReferenceLine,CartesianGrid ,BarChart, Bar, Legend,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { useGetRiskMatrixDataQuery } from "state/api";
import Header from "components/Header";
import CorruptionChip from "components/CorruptionChip";
import HealthScoreBar from "components/HealthScoreBar";
import PageWrapper from "components/PageWrapper";
import FlexBetween from "components/FlexBetween";
import { COLORS, FONTS, MOTION } from "theme/constants";
import { useNavigate } from "react-router-dom";

// ── Quadrant config ───────────────────────────────────────────────────────────
const QUADRANTS = [
  {
    label: "MONITOR",
    desc:  "Low urgency, low impact",
    x: [0, 50], y: [0, 50],
    color: COLORS.teal,
    bg:    "rgba(0,255,209,0.03)",
    position: { left: "8px", bottom: "8px" },
  },
  {
    label: "PLAN",
    desc:  "High impact, not yet urgent",
    x: [0, 50], y: [50, 100],
    color: "#8B5CF6",
    bg:    "rgba(139,92,246,0.03)",
    position: { left: "8px", top: "8px" },
  },
  {
    label: "ACT",
    desc:  "Urgent but contained",
    x: [50, 100], y: [0, 50],
    color: COLORS.amber,
    bg:    "rgba(255,176,32,0.03)",
    position: { right: "8px", bottom: "8px" },
  },
  {
    label: "CRISIS",
    desc:  "High urgency, high impact",
    x: [50, 100], y: [50, 100],
    color: COLORS.red,
    bg:    "rgba(255,68,68,0.05)",
    position: { right: "8px", top: "8px" },
  },
];

// ── Custom dot ────────────────────────────────────────────────────────────────
const CustomDot = (props) => {
  const { cx, cy, payload, isFiltered, onClick } = props;
  const isCorrupt = payload.isCorruptFlag;
  const color = isCorrupt ? COLORS.red : COLORS.teal;
  const size = Math.max(6, Math.min(22,
    Math.sqrt((payload.extrapolatedLoss || 5000) / 500) + 6
  ));

  if (isFiltered && !isCorrupt) return null;

  return (
    <motion.g
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: 1,
        opacity: isFiltered && !isCorrupt ? 0 : 1,
      }}
      transition={{ duration: 0.3 }}
    >
      <circle
        cx={cx} cy={cy} r={size}
        fill={`${color}22`}
        stroke={color}
        strokeWidth={1.5}
        style={{
          cursor: "pointer",
          filter: `drop-shadow(0 0 ${isCorrupt ? "8px" : "4px"} ${color}${isCorrupt ? "99" : "66"})`,
          animation: isCorrupt ? "dotPulse 1.5s infinite" : "none",
        }}
        onClick={() => onClick(payload)}
      />
      {isCorrupt && (
        <circle
          cx={cx} cy={cy} r={size + 4}
          fill="none"
          stroke={color}
          strokeWidth={1}
          opacity={0.3}
          style={{
            animation: "ringPulse 1.5s infinite",
          }}
        />
      )}
    </motion.g>
  );
};

// ── Custom tooltip ────────────────────────────────────────────────────────────
const RiskTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const color = d.isCorruptFlag ? COLORS.red : COLORS.teal;
  return (
    <Box sx={{
      backgroundColor: COLORS.bgOverlay,
      border: `1px solid ${color}44`,
      borderRadius: "8px",
      p: "0.7rem 1rem",
      backdropFilter: "blur(12px)",
      boxShadow: `0 0 20px ${color}22`,
    }}>
      <Typography sx={{
        fontSize: "13px",
        fontWeight: 500,
        color: "#fff",
        mb: "4px",
      }}>
        {d.targetEntity}
      </Typography>
      <Typography sx={{
        fontSize: "10px",
        color: COLORS.textMuted,
        fontFamily: FONTS.mono,
        mb: "6px",
      }}>
        {d.category} · {d.frameworkType}
      </Typography>
      {[
        { label: "Health",   value: d.healthScore,    color: COLORS.teal },
        { label: "Urgency",  value: d.urgencyScore,   color: COLORS.amber },
        { label: "Impact",   value: d.impactScore,    color: "#8B5CF6" },
        ...(d.extrapolatedLoss > 0 ? [{
          label: "Loss",
          value: `₹${d.extrapolatedLoss.toLocaleString()}`,
          color: COLORS.red,
        }] : []),
      ].map(({ label, value, color: c }, i) => (
        <Box key={i} display="flex" justifyContent="space-between" gap="1.5rem" mb="2px">
          <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary }}>
            {label}
          </Typography>
          <Typography sx={{
            fontSize: "11px",
            fontWeight: 600,
            color: c,
            fontFamily: FONTS.mono,
          }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

// ── Entity drawer ─────────────────────────────────────────────────────────────
const EntityDrawer = ({ node, open, onClose }) => {
  const navigate = useNavigate();
  if (!node) return null;
  const color = node.isCorruptFlag ? COLORS.red : COLORS.teal;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: "320px",
          backgroundColor: COLORS.bgCard,
          backdropFilter: "blur(20px)",
          borderLeft: `1px solid ${color}33`,
          p: "1.5rem",
          boxShadow: `inset 0 0 30px ${color}08`,
        },
      }}
    >
      <Box>
        {/* TOP ACCENT */}
        <Box sx={{
          height: "2px",
          background: `linear-gradient(90deg, ${color}, transparent)`,
          mb: "1.2rem",
          borderRadius: "1px",
          boxShadow: `0 0 8px ${color}`,
        }} />

        <FlexBetween mb="1rem">
          <Typography sx={{
            fontSize: "14px",
            fontWeight: 500,
            color: "#fff",
          }}>
            {node.targetEntity}
          </Typography>
          <CorruptionChip isCorrupt={node.isCorruptFlag} />
        </FlexBetween>

        <Typography sx={{
          fontSize: "10px",
          color: COLORS.textMuted,
          fontFamily: FONTS.mono,
          mb: "1.2rem",
          letterSpacing: "0.08em",
        }}>
          {node.category?.toUpperCase()} · {node.frameworkType}
        </Typography>

        <HealthScoreBar score={node.healthScore} />

        <Divider sx={{
          my: "1.2rem",
          borderColor: COLORS.glassBorder,
        }} />

        {/* METRICS GRID */}
        <Box display="grid" gridTemplateColumns="1fr 1fr" gap="0.75rem" mb="1.2rem">
          {[
            { label: "Urgency",  value: node.urgencyScore,  color: COLORS.amber },
            { label: "Impact",   value: node.impactScore,   color: "#8B5CF6" },
          ].map(({ label, value, color: c }) => (
            <Box key={label} sx={{
              p: "0.75rem",
              borderRadius: "8px",
              border: `1px solid ${c}22`,
              backgroundColor: `${c}08`,
              textAlign: "center",
            }}>
              <Typography sx={{
                fontSize: "9px",
                color: COLORS.textDim,
                fontFamily: FONTS.mono,
                letterSpacing: "0.1em",
                mb: "4px",
              }}>
                {label.toUpperCase()}
              </Typography>
              <Typography sx={{
                fontSize: "20px",
                fontWeight: 600,
                color: c,
                fontFamily: FONTS.mono,
                textShadow: `0 0 12px ${c}66`,
              }}>
                {value}
              </Typography>
            </Box>
          ))}
        </Box>

        {node.extrapolatedLoss > 0 && (
          <Box sx={{
            p: "0.75rem",
            borderRadius: "8px",
            border: `1px solid ${COLORS.redBorder}`,
            backgroundColor: COLORS.redDim,
            mb: "1.2rem",
          }}>
            <Typography sx={{
              fontSize: "9px",
              color: COLORS.red,
              fontFamily: FONTS.mono,
              letterSpacing: "0.1em",
              mb: "4px",
            }}>
              EXTRAPOLATED LOSS
            </Typography>
            <Typography sx={{
              fontSize: "18px",
              fontWeight: 600,
              color: COLORS.red,
              fontFamily: FONTS.mono,
              textShadow: `0 0 12px ${COLORS.redGlow}`,
            }}>
              ₹{node.extrapolatedLoss.toLocaleString()}
            </Typography>
          </Box>
        )}

        <Button
          fullWidth
          onClick={() => { navigate("/audits"); onClose(); }}
          sx={{
            background: `linear-gradient(135deg, ${color}, ${color}aa)`,
            color: "#0F1117",
            fontWeight: 600,
            fontSize: "12px",
            textTransform: "none",
            fontFamily: FONTS.mono,
            letterSpacing: "0.06em",
            borderRadius: "8px",
            py: "0.6rem",
            boxShadow: `0 0 20px ${color}33`,
            "&:hover": {
              boxShadow: `0 0 30px ${color}55`,
            },
          }}
        >
          INITIATE AUDIT →
        </Button>
      </Box>
    </Drawer>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const RiskMatrix = () => {
  const { data: nodes = [], isLoading } = useGetRiskMatrixDataQuery();
  const [filterCorrupt, setFilterCorrupt] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleDotClick = (payload) => {
    setSelectedNode(payload);
    setDrawerOpen(true);
  };

  const corruptCount = nodes.filter((n) => n.isCorruptFlag).length;

  return (
    <PageWrapper>
      <Box m="1.5rem 2rem">
      <FlexBetween mb="1.5rem">
        <Header
          title="RISK MATRIX"
          subtitle="Scatter analysis — urgency × impact with loss magnitude"
        />
        <Box display="flex" gap="0.75rem" alignItems="center">
          <Typography sx={{
            fontSize: "11px",
            color: COLORS.textMuted,
            fontFamily: FONTS.mono,
          }}>
            {corruptCount} corrupt
          </Typography>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button
              onClick={() => setFilterCorrupt(!filterCorrupt)}
              sx={{
                fontSize: "11px",
                textTransform: "none",
                fontFamily: FONTS.mono,
                letterSpacing: "0.06em",
                borderRadius: "8px",
                px: "1rem",
                py: "0.4rem",
                border: filterCorrupt
                  ? `1px solid ${COLORS.redBorder}`
                  : `1px solid ${COLORS.glassBorder}`,
                backgroundColor: filterCorrupt
                  ? COLORS.redDim
                  : COLORS.glassSurface,
                color: filterCorrupt ? COLORS.red : COLORS.textSecondary,
                transition: "all 0.2s",
              }}
            >
              {filterCorrupt ? "● CORRUPT ONLY" : "○ ALL ENTITIES"}
            </Button>
          </motion.div>
        </Box>
      </FlexBetween>

      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem">
          <CircularProgress sx={{ color: COLORS.teal }} />
        </Box>
      ) : (
        <Box sx={{
          borderRadius: "12px",
          border: `1px solid ${COLORS.glassBorder}`,
          backgroundColor: COLORS.bgCardAlt,
          backdropFilter: "blur(10px)",
          p: "1.4rem",
          position: "relative",
          overflow: "hidden",
        }}>

          {/* QUADRANT BACKGROUNDS */}
          <Box sx={{
            position: "absolute",
            top: "70px",
            left: "50px",
            right: "20px",
            bottom: "50px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gridTemplateRows: "1fr 1fr",
            pointerEvents: "none",
            zIndex: 0,
          }}>
            {QUADRANTS.map((q) => (
              <Box
                key={q.label}
                sx={{
                  backgroundColor: q.bg,
                  border: `0.5px solid ${q.color}11`,
                  display: "flex",
                  alignItems: q.position.top ? "flex-start" : "flex-end",
                  justifyContent: q.position.left ? "flex-start" : "flex-end",
                  p: "8px",
                }}
              >
                <Typography sx={{
                  fontSize: "9px",
                  fontWeight: 700,
                  color: `${q.color}66`,
                  fontFamily: FONTS.mono,
                  letterSpacing: "0.14em",
                }}>
                  {q.label}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* SCATTER CHART */}
          <Box sx={{ position: "relative", zIndex: 1 }}>
            <style>{`
              @keyframes dotPulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.6; }
              }
              @keyframes ringPulse {
                0% { transform: scale(1); opacity: 0.3; }
                100% { transform: scale(1.8); opacity: 0; }
              }
            `}</style>
            <ResponsiveContainer width="100%" height={440}>
              <ScatterChart margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
                <CartesianGrid
                  strokeDasharray="1 5"
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  type="number"
                  dataKey="urgencyScore"
                  name="Urgency"
                  domain={[0, 100]}
                  tick={{
                    fontSize: 9,
                    fill: "rgba(255,255,255,0.2)",
                    fontFamily: FONTS.mono,
                  }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "URGENCY →",
                    position: "insideBottom",
                    offset: -5,
                    fontSize: 9,
                    fill: "rgba(255,255,255,0.2)",
                    fontFamily: FONTS.mono,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="impactScore"
                  name="Impact"
                  domain={[0, 100]}
                  tick={{
                    fontSize: 9,
                    fill: "rgba(255,255,255,0.2)",
                    fontFamily: FONTS.mono,
                  }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "IMPACT →",
                    angle: -90,
                    position: "insideLeft",
                    offset: 15,
                    fontSize: 9,
                    fill: "rgba(255,255,255,0.2)",
                    fontFamily: FONTS.mono,
                  }}
                />
                {/* MIDPOINT REFERENCE LINES */}
                <ReferenceLine
                  x={50}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={1}
                />
                <ReferenceLine
                  y={50}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={1}
                />
                <Tooltip
                  content={<RiskTooltip />}
                  cursor={false}
                />
                <Scatter
                  data={nodes}
                  shape={(props) => (
                    <CustomDot
                      {...props}
                      isFiltered={filterCorrupt}
                      onClick={handleDotClick}
                    />
                  )}
                >
                  {nodes.map((node) => (
                    <Cell
                      key={node._id}
                      fill={node.isCorruptFlag ? COLORS.red : COLORS.teal}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </Box>

          {/* DOT SIZE LEGEND */}
          <Box display="flex" gap="1.5rem" mt="0.5rem" flexWrap="wrap">
            <Box display="flex" alignItems="center" gap="6px">
              <Box sx={{
                width: 10, height: 10, borderRadius: "50%",
                border: `1.5px solid ${COLORS.teal}`,
                backgroundColor: `${COLORS.teal}22`,
              }} />
              <Typography sx={{
                fontSize: "10px",
                color: COLORS.textSecondary,
                fontFamily: FONTS.mono,
              }}>
                NOMINAL
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" gap="6px">
              <Box sx={{
                width: 10, height: 10, borderRadius: "50%",
                border: `1.5px solid ${COLORS.red}`,
                backgroundColor: `${COLORS.red}22`,
                boxShadow: `0 0 6px ${COLORS.red}`,
              }} />
              <Typography sx={{
                fontSize: "10px",
                color: COLORS.textSecondary,
                fontFamily: FONTS.mono,
              }}>
                CORRUPT
              </Typography>
            </Box>
            <Typography sx={{
              fontSize: "10px",
              color: COLORS.textDim,
              fontFamily: FONTS.mono,
            }}>
              DOT SIZE = LOSS MAGNITUDE
            </Typography>
          </Box>
        </Box>
      )}

      {/* ENTITY DRAWER */}
      <EntityDrawer
        node={selectedNode}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </Box></PageWrapper>
  );
};

export default RiskMatrix;