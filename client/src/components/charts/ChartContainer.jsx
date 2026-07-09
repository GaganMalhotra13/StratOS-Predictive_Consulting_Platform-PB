import React from "react";
import { Box, Typography } from "@mui/material";
import { motion } from "framer-motion";
import { COLORS, FONTS, MOTION } from "theme/constants";
import FlexBetween from "components/FlexBetween";

const ChartContainer = ({
  title,
  subtitle,
  badge,
  children,
  height = 340,
  action,
}) => (
  <motion.div
    initial={MOTION.fadeUp.initial}
    animate={MOTION.fadeUp.animate}
    transition={{ duration: 0.4 }}
  >
    <Box sx={{
      borderRadius: "12px",
      border: `1px solid ${COLORS.glassBorder}`,
      backgroundColor: COLORS.bgCardAlt,
      backdropFilter: "blur(10px)",
      p: "1.4rem",
      height: "100%",
    }}>
      <FlexBetween mb="1.2rem">
        <Box>
          <Typography sx={{
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.12em",
            color: COLORS.textMuted,
            fontFamily: FONTS.mono,
            textTransform: "uppercase",
            mb: "3px",
          }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{
              fontSize: "12px",
              color: COLORS.textSecondary,
            }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box display="flex" gap="0.5rem" alignItems="center">
          {badge && (
            <Box sx={{
              px: "8px", py: "3px",
              border: `1px solid ${COLORS.tealBorder}`,
              borderRadius: "4px",
              backgroundColor: COLORS.tealDim,
            }}>
              <Typography sx={{
                fontSize: "9px",
                color: COLORS.teal,
                fontFamily: FONTS.mono,
                letterSpacing: "0.08em",
                fontWeight: 600,
              }}>
                {badge}
              </Typography>
            </Box>
          )}
          {action}
        </Box>
      </FlexBetween>
      <Box sx={{ height }}>
        {children}
      </Box>
    </Box>
  </motion.div>
);

export default ChartContainer;