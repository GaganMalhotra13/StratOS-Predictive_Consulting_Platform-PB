import React, { useState } from "react";
import { Box, Grid, Typography, CircularProgress } from "@mui/material";
import {
  PieChart, Pie, Cell, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { motion } from "framer-motion";
import { useGetBreakdownDataQuery } from "state/api";
import Header from "components/Header";
import PageWrapper from "components/PageWrapper";
import ChartContainer from "components/charts/ChartContainer";
import { COLORS, FONTS, MOTION } from "theme/constants";

const HEALTH_COLORS  = [COLORS.teal, COLORS.amber, COLORS.red];
const AUDIT_COLORS   = [COLORS.amber, "#8B5CF6", COLORS.teal];
const CATEGORY_COLOR = ["#3B82F6", "#8B5CF6", COLORS.teal, COLORS.amber, COLORS.red, "#EC4899"];

// ── Custom tooltip ─────────────────────────────────────────────────────────
const PieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { name, value, payload: p } = payload[0];
  return (
    <Box sx={{
      backgroundColor: COLORS.bgOverlay,
      border: `1px solid ${COLORS.tealBorder}`,
      borderRadius: "8px",
      p: "0.6rem 1rem",
      backdropFilter: "blur(12px)",
    }}>
      <Typography sx={{
        fontSize: "12px",
        fontWeight: 500,
        color: "#fff",
        mb: "2px",
      }}>
        {name}
      </Typography>
      <Typography sx={{
        fontSize: "14px",
        fontWeight: 700,
        color: COLORS.teal,
        fontFamily: FONTS.mono,
        textShadow: `0 0 8px ${COLORS.tealGlow}`,
      }}>
        {value}
      </Typography>
    </Box>
  );
};

// ── Custom label ────────────────────────────────────────────────────────────
const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name, fill }) => {
  if (percent < 0.08) return null;
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x} y={y}
      textAnchor="middle"
      dominantBaseline="central"
      style={{
        fontSize: "11px",
        fontWeight: 700,
        fontFamily: FONTS.mono,
        fill,
      }}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

// ── Stat pill ───────────────────────────────────────────────────────────────
const StatPill = ({ label, value, color, index }) => (
  <motion.div
    initial={MOTION.fadeUp.initial}
    animate={MOTION.fadeUp.animate}
    transition={MOTION.stagger(index)}
  >
    <Box sx={{
      p: "0.75rem 1rem",
      borderRadius: "8px",
      border: `1px solid ${color}22`,
      backgroundColor: `${color}08`,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
    }}>
      <Typography sx={{
        fontSize: "12px",
        color: COLORS.textSecondary,
      }}>
        {label}
      </Typography>
      <Typography sx={{
        fontSize: "18px",
        fontWeight: 700,
        color,
        fontFamily: FONTS.mono,
        textShadow: `0 0 10px ${color}66`,
      }}>
        {value}
      </Typography>
    </Box>
  </motion.div>
);

// ── Main Page ───────────────────────────────────────────────────────────────
const Breakdown = () => {
  const { data, isLoading } = useGetBreakdownDataQuery();

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="80vh">
        <CircularProgress sx={{ color: COLORS.teal }} />
      </Box>
    );
  }

  const healthData = data ? [
    { name: "Nominal",  value: data.healthBands.Nominal  || 0 },
    { name: "Watch",    value: data.healthBands.Watch    || 0 },
    { name: "Critical", value: data.healthBands.Critical || 0 },
  ] : [];

  const auditData = data ? [
    { name: "Pending",     value: data.auditStatus.Pending     || 0 },
    { name: "In Progress", value: data.auditStatus.InProgress  || 0 },
    { name: "Resolved",    value: data.auditStatus.Resolved    || 0 },
  ] : [];

  const categoryData = data
    ? Object.entries(data.categoryMap || {}).map(([k, v]) => ({
        name: k, value: v,
      }))
    : [];

  return (
    <PageWrapper>
      <Box m="1.5rem 2rem">
      <Header
        title="BREAKDOWN"
        subtitle="Health distribution, audit status, and entity categories"
      />

      <Grid container spacing={2} mt="0.25rem">

        {/* HEALTH BAND PIE */}
        <Grid item xs={12} md={6}>
          <ChartContainer
            title="Health Band Distribution"
            subtitle="Entity spread across health zones"
            height={280}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthData}
                  cx="50%" cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={3}
                  dataKey="value"
                  labelLine={false}
                  label={renderLabel}
                >
                  {healthData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={HEALTH_COLORS[i]}
                      stroke="transparent"
                      style={{
                        filter: `drop-shadow(0 0 6px ${HEALTH_COLORS[i]}66)`,
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>

          {/* Health stats */}
          <Box display="flex" flexDirection="column" gap="0.5rem" mt="0.75rem">
            {healthData.map((d, i) => (
              <StatPill
                key={d.name}
                label={d.name}
                value={d.value}
                color={HEALTH_COLORS[i]}
                index={i}
              />
            ))}
          </Box>
        </Grid>

        {/* AUDIT STATUS PIE */}
        <Grid item xs={12} md={6}>
          <ChartContainer
            title="Audit Status Distribution"
            subtitle="Pipeline status across all blueprints"
            height={280}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={auditData}
                  cx="50%" cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={3}
                  dataKey="value"
                  labelLine={false}
                  label={renderLabel}
                >
                  {auditData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={AUDIT_COLORS[i]}
                      stroke="transparent"
                      style={{
                        filter: `drop-shadow(0 0 6px ${AUDIT_COLORS[i]}66)`,
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>

          {/* Audit stats */}
          <Box display="flex" flexDirection="column" gap="0.5rem" mt="0.75rem">
            {auditData.map((d, i) => (
              <StatPill
                key={d.name}
                label={d.name}
                value={d.value}
                color={AUDIT_COLORS[i]}
                index={i}
              />
            ))}
          </Box>
        </Grid>

        {/* CATEGORY BREAKDOWN */}
        {categoryData.length > 0 && (
          <Grid item xs={12}>
            <ChartContainer
              title="Entity Category Breakdown"
              subtitle="Distribution across assessment categories"
              height={260}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%" cy="50%"
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) =>
                      percent > 0.07
                        ? `${name} ${(percent * 100).toFixed(0)}%`
                        : ""
                    }
                    labelLine={{
                      stroke: "rgba(255,255,255,0.1)",
                      strokeWidth: 1,
                    }}
                  >
                    {categoryData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={CATEGORY_COLOR[i % CATEGORY_COLOR.length]}
                        stroke="transparent"
                        style={{
                          filter: `drop-shadow(0 0 5px ${CATEGORY_COLOR[i % CATEGORY_COLOR.length]}55)`,
                        }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </Grid>
        )}
      </Grid>
    </Box></PageWrapper>
  );
};

export default Breakdown;