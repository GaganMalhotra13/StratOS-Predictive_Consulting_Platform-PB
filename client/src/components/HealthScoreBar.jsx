import React from "react";
import { Box, Typography } from "@mui/material";
import { motion } from "framer-motion";
import { HEALTH, FONTS } from "theme/constants";


const getConfig = (score) => ({
  color: HEALTH.getColor(score),
  glow:  HEALTH.getGlow(score),
  bg:    HEALTH.getBg(score),
  label: HEALTH.getLabel(score),
});

const HealthScoreBar = ({ score, showLabel = true }) => {
  const cfg = getConfig(score);

  return (
    <Box sx={{ width: "100%" }}>
      {showLabel && (
        <Box sx={{ display: "flex", justifyContent: "space-between", mb: "5px" }}>
          <Typography
            sx={{
              fontSize: "9px",
              color: "rgba(255,255,255,0.3)",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            Health Index
          </Typography>
          <Typography
            sx={{
              fontSize: "11px",
              fontWeight: 600,
              color: cfg.color,
              fontFamily: "'JetBrains Mono', monospace",
              textShadow: `0 0 8px ${cfg.glow}`,
            }}
          >
            {score}
            <span style={{ fontSize: "9px", opacity: 0.6 }}>/100</span>
          </Typography>
        </Box>
      )}

      {/* TRACK */}
      <Box
        sx={{
          height: "4px",
          borderRadius: "2px",
          backgroundColor: "rgba(255,255,255,0.06)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
          style={{
            height: "100%",
            borderRadius: "2px",
            background: `linear-gradient(90deg, ${cfg.color}88, ${cfg.color})`,
            boxShadow: `0 0 8px ${cfg.glow}`,
            position: "relative",
          }}
        />
      </Box>
    </Box>
  );
};

export default HealthScoreBar;