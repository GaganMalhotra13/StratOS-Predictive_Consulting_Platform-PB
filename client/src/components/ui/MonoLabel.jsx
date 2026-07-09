import React from "react";
import { Typography } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

const MonoLabel = ({
  children,
  color = COLORS.textMuted,
  size = "9px",
  spacing = "0.12em",
  sx = {},
}) => (
  <Typography
    sx={{
      fontSize: size,
      fontWeight: 600,
      letterSpacing: spacing,
      color,
      fontFamily: FONTS.mono,
      textTransform: "uppercase",
      ...sx,
    }}
  >
    {children}
  </Typography>
);

export default MonoLabel;