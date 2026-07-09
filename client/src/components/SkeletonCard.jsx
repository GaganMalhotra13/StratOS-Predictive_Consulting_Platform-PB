import React from "react";
import { Box } from "@mui/material";
import { motion } from "framer-motion";
import { COLORS } from "theme/constants";

const shimmer = {
  animate: {
    backgroundPosition: ["200% 0", "-200% 0"],
  },
  transition: {
    duration:   1.8,
    ease:       "linear",
    repeat:     Infinity,
  },
};

const SkeletonLine = ({ width = "100%", height = "12px", mb = "8px" }) => (
  <motion.div
    animate={shimmer.animate}
    transition={shimmer.transition}
    style={{
      width,
      height,
      borderRadius:      "4px",
      marginBottom:      mb,
      background:        `linear-gradient(90deg,
        rgba(255,255,255,0.04) 0%,
        rgba(255,255,255,0.08) 50%,
        rgba(255,255,255,0.04) 100%)`,
      backgroundSize:    "200% 100%",
    }}
  />
);

export const SkeletonCard = () => (
  <Box sx={{
    borderRadius:    "12px",
    border:          `1px solid ${COLORS.glassBorder}`,
    backgroundColor: COLORS.bgCard,
    p:               "1.2rem",
    overflow:        "hidden",
  }}>
    <Box sx={{
      height:          "2px",
      backgroundColor: "rgba(255,255,255,0.04)",
      mb:              "1rem",
    }} />
    <Box display="flex" justifyContent="space-between" mb="0.75rem">
      <Box flex={1} mr="1rem">
        <SkeletonLine width="70%" height="13px" mb="6px" />
        <SkeletonLine width="45%" height="9px" />
      </Box>
      <SkeletonLine width="80px" height="22px" mb="0" />
    </Box>
    <SkeletonLine width="100%" height="4px" mb="6px" />
    <SkeletonLine width="50%" height="10px" mb="12px" />
    <Box display="flex" justifyContent="space-between">
      <SkeletonLine width="70px" height="24px" mb="0" />
      <SkeletonLine width="24px" height="24px" mb="0" />
    </Box>
  </Box>
);

export const SkeletonGrid = ({ count = 6 }) => (
  <Box
    sx={{
      display:             "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
      gap:                 "1rem",
    }}
  >
    {Array.from({ length: count }).map((_, i) => (
      <motion.div
        key={i}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: i * 0.05 }}
      >
        <SkeletonCard />
      </motion.div>
    ))}
  </Box>
);

export const SkeletonStatRow = () => (
  <Box
    sx={{
      display:             "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap:                 "1rem",
      mb:                  "1rem",
    }}
  >
    {Array.from({ length: 4 }).map((_, i) => (
      <Box
        key={i}
        sx={{
          borderRadius:    "12px",
          border:          `1px solid ${COLORS.glassBorder}`,
          backgroundColor: COLORS.bgCard,
          p:               "1.2rem",
        }}
      >
        <SkeletonLine width="60%" height="9px" mb="10px" />
        <SkeletonLine width="45%" height="26px" mb="8px" />
        <SkeletonLine width="75%" height="9px" mb="0" />
      </Box>
    ))}
  </Box>
);

export default SkeletonCard;