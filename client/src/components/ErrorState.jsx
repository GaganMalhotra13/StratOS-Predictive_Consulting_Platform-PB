// client/src/components/ErrorState.jsx
// Reusable error, empty, and loading states.
// Use on every page that calls an RTK query.
//
// Usage:
//   if (isLoading)         return <PageLoader />;
//   if (isError)           return <ErrorState onRetry={refetch} />;
//   if (data.length === 0) return <EmptyState ... />;

import React from "react";
import { Box, Typography, Button, CircularProgress } from "@mui/material";
import { motion } from "framer-motion";
import { COLORS, FONTS } from "theme/constants";

// ─────────────────────────────────────────────────────────────────────────────
// Full-page loader
// ─────────────────────────────────────────────────────────────────────────────
export const PageLoader = () => (
  <Box
    display="flex"
    alignItems="center"
    justifyContent="center"
    flexDirection="column"
    gap="1rem"
    sx={{ height: "60vh" }}
  >
    <CircularProgress
      size={28}
      thickness={2.5}
      sx={{ color: COLORS.teal }}
    />
    <Typography sx={{
      fontFamily:    FONTS.mono,
      fontSize:      "10px",
      letterSpacing: "0.12em",
      color:         COLORS.textDim,
      textTransform: "uppercase",
    }}>
      Loading…
    </Typography>
  </Box>
);

// ─────────────────────────────────────────────────────────────────────────────
// API error state
// ─────────────────────────────────────────────────────────────────────────────
export const ErrorState = ({
  message = "Failed to load data.",
  onRetry,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
  >
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      flexDirection="column"
      gap="1rem"
      sx={{
        height: "60vh",
        textAlign: "center",
        p: "2rem",
      }}
    >
      {/* Error icon */}
      <Box sx={{
        width: 48, height: 48,
        borderRadius: "12px",
        border: `1px solid ${COLORS.redBorder}`,
        backgroundColor: COLORS.redDim,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "20px",
      }}>
        ⚠
      </Box>

      <Box>
        <Typography sx={{
          fontFamily:    FONTS.display,
          fontSize:      "1rem",
          fontWeight:    600,
          color:         "#fff",
          mb:            "6px",
        }}>
          Something went wrong
        </Typography>
        <Typography sx={{
          fontFamily: FONTS.sans,
          fontSize:   "13px",
          color:      COLORS.textSecondary,
          maxWidth:   "320px",
        }}>
          {message}
        </Typography>
      </Box>

      {onRetry && (
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <Button
            onClick={onRetry}
            sx={{
              fontFamily:      FONTS.sans,
              fontSize:        "12px",
              fontWeight:      600,
              textTransform:   "none",
              color:           COLORS.teal,
              border:          `1px solid ${COLORS.tealBorder}`,
              borderRadius:    "7px",
              px:              "1.2rem",
              py:              "0.45rem",
              backgroundColor: COLORS.tealDim,
              "&:hover":       { backgroundColor: "rgba(0,255,209,0.1)" },
            }}
          >
            Try again →
          </Button>
        </motion.div>
      )}
    </Box>
  </motion.div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Empty state — contextual per page
// ─────────────────────────────────────────────────────────────────────────────
export const EmptyState = ({
  title = "Nothing here yet.",
  description,
  action,
  onAction,
}) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.35 }}
  >
    <Box sx={{
      mt: "3rem",
      p: "3rem",
      borderRadius: "14px",
      border: `1px solid ${COLORS.glassBorder}`,
      backgroundColor: COLORS.glassSurface,
      textAlign: "center",
      maxWidth: "480px",
      mx: "auto",
    }}>
      <Typography sx={{
        fontFamily:    FONTS.display,
        fontSize:      "1rem",
        fontWeight:    600,
        color:         "#fff",
        mb:            "0.5rem",
      }}>
        {title}
      </Typography>
      {description && (
        <Typography sx={{
          fontFamily: FONTS.sans,
          fontSize:   "13px",
          color:      COLORS.textSecondary,
          lineHeight: 1.65,
          mb:         action ? "1.5rem" : 0,
        }}>
          {description}
        </Typography>
      )}
      {action && onAction && (
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          style={{ display: "inline-block" }}>
          <Button
            onClick={onAction}
            sx={{
              fontFamily:    FONTS.sans,
              fontSize:      "12px",
              fontWeight:    700,
              textTransform: "none",
              background:    `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color:         "#0B0D12",
              borderRadius:  "8px",
              px:            "1.4rem",
              py:            "0.55rem",
              boxShadow:     `0 0 18px ${COLORS.tealGlow}`,
            }}
          >
            {action}
          </Button>
        </motion.div>
      )}
    </Box>
  </motion.div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Inline skeleton row — for DataGrid / list loading
// ─────────────────────────────────────────────────────────────────────────────
export const SkeletonRows = ({ count = 5 }) => (
  <Box>
    {Array.from({ length: count }).map((_, i) => (
      <Box
        key={i}
        sx={{
          height: "52px",
          borderRadius: "8px",
          backgroundColor: COLORS.glassSurface,
          mb: "8px",
          animation: "skelPulse 1.6s ease-in-out infinite",
          animationDelay: `${i * 0.1}s`,
          "@keyframes skelPulse": {
            "0%, 100%": { opacity: 0.4 },
            "50%":      { opacity: 0.8 },
          },
        }}
      />
    ))}
  </Box>
);