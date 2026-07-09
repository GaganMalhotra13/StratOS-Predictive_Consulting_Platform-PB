import React from "react";
import { Box, Typography } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

// ─────────────────────────────────────────────────────────────────────────────
// Header
// title    → Sora, bold, large — earns visual weight
// subtitle → Inter, muted — supporting context
// ─────────────────────────────────────────────────────────────────────────────
const Header = ({ title, subtitle }) => (
  <Box>
    <Typography
      sx={{
        fontFamily:    FONTS.display,
        fontSize:      "1.75rem",
        fontWeight:    700,
        letterSpacing: "-0.025em",
        lineHeight:    1.15,
        color:         "#fff",
        mb:            "3px",
      }}
    >
      {title}
    </Typography>
    {subtitle && (
      <Typography
        sx={{
          fontFamily: FONTS.sans,
          fontSize:   "13px",
          color:      COLORS.textSecondary,
          lineHeight: 1.5,
          fontWeight: 400,
        }}
      >
        {subtitle}
      </Typography>
    )}
  </Box>
);

export default Header;