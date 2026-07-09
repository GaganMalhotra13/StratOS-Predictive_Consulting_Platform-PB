import React from "react";
import { Box } from "@mui/material";
import { motion } from "framer-motion";

const GlowCard = ({
  children,
  glowColor = "rgba(0,255,209,0.15)",
  borderColor = "rgba(255,255,255,0.06)",
  hoverBorderColor = "rgba(255,255,255,0.12)",
  sx = {},
  onClick,
}) => {
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.005 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      style={{ height: "100%" }}
    >
      <Box
        onClick={onClick}
        sx={{
          position: "relative",
          borderRadius: "12px",
          border: `1px solid ${borderColor}`,
          backgroundColor: "rgba(19,19,26,0.8)",
          backdropFilter: "blur(10px)",
          overflow: "hidden",
          cursor: onClick ? "pointer" : "default",
          transition: "border-color 0.2s, box-shadow 0.2s",
          "&:hover": {
            borderColor: hoverBorderColor,
            boxShadow: `0 0 20px ${glowColor}`,
          },
          ...sx,
        }}
      >
        {children}
      </Box>
    </motion.div>
  );
};

export default GlowCard;