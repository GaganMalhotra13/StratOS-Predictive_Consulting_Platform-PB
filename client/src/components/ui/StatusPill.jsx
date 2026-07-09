import React from "react";
import { Box, Typography } from "@mui/material";
import { FONTS } from "theme/constants";

const StatusPill = ({ label, color, bg, border, glow }) => (
  <Box
    sx={{
      display: "inline-flex",
      alignItems: "center",
      gap: "5px",
      px: "8px",
      py: "3px",
      borderRadius: "6px",
      backgroundColor: bg,
      border: `1px solid ${border}`,
      boxShadow: glow ? `0 0 8px ${glow}` : "none",
    }}
  >
    <Box
      sx={{
        width: 5,
        height: 5,
        borderRadius: "50%",
        backgroundColor: color,
        boxShadow: `0 0 5px ${color}`,
        flexShrink: 0,
      }}
    />
    <Typography
      sx={{
        fontSize: "9px",
        fontWeight: 600,
        color,
        letterSpacing: "0.1em",
        fontFamily: FONTS.mono,
      }}
    >
      {label}
    </Typography>
  </Box>
);

export default StatusPill;