import React from "react";
import { Box } from "@mui/material";
import { COLORS } from "theme/constants";

const GlassBox = ({
  children,
  p = "1.4rem",
  borderColor = COLORS.glassBorder,
  glowColor,
  sx = {},
  ...props
}) => (
  <Box
    sx={{
      borderRadius: "12px",
      border: `1px solid ${borderColor}`,
      backgroundColor: COLORS.bgCardAlt,
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      p,
      transition: "border-color 0.2s, box-shadow 0.2s",
      ...(glowColor && {
        "&:hover": {
          borderColor: glowColor,
          boxShadow: `0 0 20px ${glowColor}`,
        },
      }),
      ...sx,
    }}
    {...props}
  >
    {children}
  </Box>
);

export default GlassBox;