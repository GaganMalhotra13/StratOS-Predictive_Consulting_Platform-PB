import React from "react";
import { Box, Typography } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

const CorruptionChip = ({ isCorrupt, size = "sm" }) => {
  const healthyConfig = {
  label:  "NOMINAL",
  bg:     COLORS.tealDim,
  border: COLORS.tealBorder,
  color:  COLORS.teal,
  dot:    COLORS.teal,
  glow:   `0 0 20px ${COLORS.tealDim}`,
};

// Corrupt config:
const corruptConfig = {
  label:  "SYSTEMIC LAG",
  bg:     COLORS.redDim,
  border: COLORS.redBorder,
  color:  COLORS.red,
  dot:    COLORS.red,
  glow:   `0 0 20px ${COLORS.redDim}`,
};

  const config = isCorrupt ? corruptConfig : healthyConfig;

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        px: size === "sm" ? "8px" : "10px",
        py: size === "sm" ? "3px" : "4px",
        borderRadius: "6px",
        backgroundColor: config.bg,
        border: `1px solid ${config.border}`,
        boxShadow: config.glow,
      }}
    >
      <Box
        sx={{
          width: size === "sm" ? 5 : 6,
          height: size === "sm" ? 5 : 6,
          borderRadius: "50%",
          backgroundColor: config.dot,
          boxShadow: `0 0 6px ${config.dot}`,
          flexShrink: 0,
          animation: isCorrupt ? "corruptPulse 1.5s infinite" : "none",
          "@keyframes corruptPulse": {
            "0%, 100%": { opacity: 1, transform: "scale(1)" },
            "50%": { opacity: 0.5, transform: "scale(0.8)" },
          },
        }}
      />
      <Typography
        sx={{
          fontSize: size === "sm" ? "9px" : "10px",
          fontWeight: 600,
          color: config.color,
          letterSpacing: "0.1em",
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        {config.label}
      </Typography>
    </Box>
  );
};

export default CorruptionChip;