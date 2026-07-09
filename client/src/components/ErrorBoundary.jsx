import React from "react";
import { Box, Typography, Button } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("StratOS ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            minHeight:      "400px",
            display:        "flex",
            flexDirection:  "column",
            alignItems:     "center",
            justifyContent: "center",
            p:              "2rem",
            textAlign:      "center",
          }}
        >
          {/* ACCENT LINE */}
          <Box sx={{
            width:           "60px",
            height:          "2px",
            background:      `linear-gradient(90deg, ${COLORS.red}, transparent)`,
            mb:              "1.5rem",
            boxShadow:       `0 0 8px ${COLORS.red}`,
          }} />

          <Typography sx={{
            fontSize:      "10px",
            fontWeight:    600,
            letterSpacing: "0.14em",
            color:         COLORS.red,
            fontFamily:    FONTS.mono,
            textTransform: "uppercase",
            mb:            "0.5rem",
          }}>
            Component Error
          </Typography>

          <Typography sx={{
            fontSize:   "14px",
            fontWeight: 500,
            color:      "#fff",
            mb:         "0.5rem",
          }}>
            Something went wrong in this section
          </Typography>

          <Typography sx={{
            fontSize:   "12px",
            color:      COLORS.textSecondary,
            mb:         "1.5rem",
            maxWidth:   "360px",
            lineHeight: 1.6,
          }}>
            {this.state.error?.message || "An unexpected error occurred"}
          </Typography>

          <Button
            onClick={() => this.setState({ hasError: false, error: null })}
            sx={{
              fontSize:        "11px",
              textTransform:   "none",
              fontFamily:      FONTS.mono,
              letterSpacing:   "0.08em",
              color:           COLORS.teal,
              border:          `1px solid ${COLORS.tealBorder}`,
              borderRadius:    "8px",
              px:              "1.2rem",
              py:              "0.5rem",
              "&:hover": { backgroundColor: COLORS.tealDim },
            }}
          >
            Try Again
          </Button>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;