import React from "react";
import { Typography } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

const SectionLabel = ({ children, sx = {} }) => (
  <Typography
    sx={{
      fontSize: "11px",
      fontWeight: 600,
      letterSpacing: "0.12em",
      color: COLORS.textMuted,
      fontFamily: FONTS.mono,
      textTransform: "uppercase",
      ...sx,
    }}
  >
    {children}
  </Typography>
);

export default SectionLabel;