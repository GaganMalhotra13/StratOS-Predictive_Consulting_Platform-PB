import React from "react";
import { Box, Typography } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

const ChartTooltip = ({ title, rows = [] }) => (
  <Box sx={{
    backgroundColor: COLORS.bgOverlay,
    border: `1px solid ${COLORS.tealBorder}`,
    borderRadius: "8px",
    p: "0.7rem 1rem",
    backdropFilter: "blur(12px)",
    minWidth: "140px",
  }}>
    {title && (
      <Typography sx={{
        fontSize: "9px",
        fontWeight: 700,
        letterSpacing: "0.12em",
        color: COLORS.textMuted,
        fontFamily: FONTS.mono,
        textTransform: "uppercase",
        mb: "6px",
      }}>
        {title}
      </Typography>
    )}
    {rows.map(({ label, value, color }, i) => (
      <Box
        key={i}
        display="flex"
        justifyContent="space-between"
        gap="1.5rem"
        mb={i < rows.length - 1 ? "3px" : 0}
      >
        <Typography sx={{
          fontSize: "11px",
          color: COLORS.textSecondary,
        }}>
          {label}
        </Typography>
        <Typography sx={{
          fontSize: "12px",
          fontWeight: 600,
          color: color || COLORS.teal,
          fontFamily: FONTS.mono,
          textShadow: color ? `0 0 8px ${color}66` : `0 0 8px ${COLORS.tealGlow}`,
        }}>
          {value}
        </Typography>
      </Box>
    ))}
  </Box>
);

export default ChartTooltip;