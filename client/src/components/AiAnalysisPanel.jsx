import React, { useState } from "react";
import { Box, Typography, Button, CircularProgress, Grid } from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import { useGetAiAnalysisQuery } from "state/api";
import { COLORS, FONTS } from "theme/constants";

const RISK_COLORS = {
  critical: COLORS.red,
  high:     COLORS.amber,
  medium:   "#8B5CF6",
  low:      COLORS.teal,
};

const AiAnalysisPanel = () => {
  const [enabled, setEnabled] = useState(false);

  const { data: analysis, isLoading } = useGetAiAnalysisQuery(
    undefined,
    { skip: !enabled }
  );

  return (
    <Box sx={{
      borderRadius:    "12px",
      border:          "1px solid rgba(139,92,246,0.15)",
      backgroundColor: "rgba(139,92,246,0.03)",
      p:               "1.4rem",
    }}>
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        mb="1rem"
      >
        <Box display="flex" alignItems="center" gap="8px">
          <Box sx={{
            width:           8,
            height:          8,
            borderRadius:    "50%",
            backgroundColor: "#8B5CF6",
            boxShadow:       "0 0 8px rgba(139,92,246,0.6)",
          }} />
          <Typography sx={{
            fontSize:      "11px",
            fontWeight:    700,
            letterSpacing: "0.12em",
            color:         "#8B5CF6",
            fontFamily:    FONTS.mono,
            textTransform: "uppercase",
          }}>
            AI Portfolio Analysis
          </Typography>
        </Box>

        {!enabled && (
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            <Button
              size="small"
              onClick={() => setEnabled(true)}
              sx={{
                fontSize:        "10px",
                textTransform:   "none",
                fontFamily:      FONTS.mono,
                letterSpacing:   "0.08em",
                color:           "#8B5CF6",
                border:          "1px solid rgba(139,92,246,0.3)",
                borderRadius:    "6px",
                px:              "1rem",
                py:              "0.4rem",
                backgroundColor: "rgba(139,92,246,0.07)",
                "&:hover": {
                  backgroundColor: "rgba(139,92,246,0.12)",
                },
              }}
            >
              ✦ Run Analysis
            </Button>
          </motion.div>
        )}
      </Box>

      {!enabled ? (
        <Typography sx={{
          fontSize:   "12px",
          color:      COLORS.textDim,
          lineHeight: 1.6,
        }}>
          Click Run Analysis to generate an AI-powered portfolio health
          assessment across all entities.
        </Typography>
      ) : isLoading ? (
        <Box display="flex" alignItems="center" gap="10px" py="1rem">
          <CircularProgress size={14} sx={{ color: "#8B5CF6" }} />
          <Typography sx={{
            fontSize:      "11px",
            color:         "#8B5CF6",
            fontFamily:    FONTS.mono,
            letterSpacing: "0.08em",
          }}>
            ANALYSING PORTFOLIO...
          </Typography>
        </Box>
      ) : analysis ? (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* RISK LEVEL */}
            {analysis.riskLevel && (
              <Box
                sx={{
                  display:         "inline-flex",
                  alignItems:      "center",
                  gap:             "6px",
                  px:              "10px",
                  py:              "4px",
                  borderRadius:    "6px",
                  backgroundColor: `${RISK_COLORS[analysis.riskLevel]}15`,
                  border:          `1px solid ${RISK_COLORS[analysis.riskLevel]}33`,
                  mb:              "0.75rem",
                }}
              >
                <Box sx={{
                  width:           6,
                  height:          6,
                  borderRadius:    "50%",
                  backgroundColor: RISK_COLORS[analysis.riskLevel],
                  boxShadow:       `0 0 6px ${RISK_COLORS[analysis.riskLevel]}`,
                }} />
                <Typography sx={{
                  fontSize:      "9px",
                  fontWeight:    600,
                  color:         RISK_COLORS[analysis.riskLevel],
                  fontFamily:    FONTS.mono,
                  letterSpacing: "0.08em",
                }}>
                  PORTFOLIO RISK: {analysis.riskLevel?.toUpperCase()}
                </Typography>
              </Box>
            )}

            {/* EXECUTIVE SUMMARY */}
            <Typography sx={{
              fontSize:   "13px",
              color:      COLORS.textSecondary,
              lineHeight: 1.7,
              mb:         "1rem",
            }}>
              {analysis.executiveSummary}
            </Typography>

            <Grid container spacing={1.5}>
              {/* PATTERNS */}
              {analysis.dominantPatterns?.length > 0 && (
                <Grid item xs={12} sm={6}>
                  <Box sx={{
                    p:               "0.75rem",
                    borderRadius:    "8px",
                    border:          `1px solid ${COLORS.glassBorder}`,
                    backgroundColor: COLORS.glassSurface,
                    height:          "100%",
                  }}>
                    <Typography sx={{
                      fontSize:      "8px",
                      fontWeight:    600,
                      color:         COLORS.amber,
                      fontFamily:    FONTS.mono,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      mb:            "0.5rem",
                    }}>
                      Dominant patterns
                    </Typography>
                    {analysis.dominantPatterns.map((p, i) => (
                      <Box
                        key={i}
                        display="flex"
                        gap="5px"
                        alignItems="flex-start"
                        mb="4px"
                      >
                        <Typography sx={{
                          fontSize:  "9px",
                          color:     COLORS.amber,
                          flexShrink: 0,
                          mt:        "1px",
                        }}>
                          ▸
                        </Typography>
                        <Typography sx={{
                          fontSize:   "11px",
                          color:      COLORS.textSecondary,
                          lineHeight: 1.4,
                        }}>
                          {p}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Grid>
              )}

              {/* PRIORITY ACTIONS */}
              {analysis.priorityActions?.length > 0 && (
                <Grid item xs={12} sm={6}>
                  <Box sx={{
                    p:               "0.75rem",
                    borderRadius:    "8px",
                    border:          `1px solid ${COLORS.glassBorder}`,
                    backgroundColor: COLORS.glassSurface,
                    height:          "100%",
                  }}>
                    <Typography sx={{
                      fontSize:      "8px",
                      fontWeight:    600,
                      color:         COLORS.teal,
                      fontFamily:    FONTS.mono,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      mb:            "0.5rem",
                    }}>
                      Priority actions
                    </Typography>
                    {analysis.priorityActions.map((a, i) => (
                      <Box
                        key={i}
                        display="flex"
                        gap="5px"
                        alignItems="flex-start"
                        mb="4px"
                      >
                        <Typography sx={{
                          fontSize:  "9px",
                          color:     COLORS.teal,
                          flexShrink: 0,
                          mt:        "1px",
                        }}>
                          ✓
                        </Typography>
                        <Typography sx={{
                          fontSize:   "11px",
                          color:      COLORS.textSecondary,
                          lineHeight: 1.4,
                        }}>
                          {a}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Grid>
              )}

              {/* FORECAST */}
              {analysis.portfolioForecast && (
                <Grid item xs={12}>
                  <Box sx={{
                    p:               "0.75rem",
                    borderRadius:    "8px",
                    border:          "1px solid rgba(139,92,246,0.15)",
                    backgroundColor: "rgba(139,92,246,0.04)",
                  }}>
                    <Typography sx={{
                      fontSize:      "8px",
                      fontWeight:    600,
                      color:         "#8B5CF6",
                      fontFamily:    FONTS.mono,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      mb:            "4px",
                    }}>
                      Portfolio forecast
                    </Typography>
                    <Typography sx={{
                      fontSize:   "12px",
                      color:      COLORS.textSecondary,
                      lineHeight: 1.6,
                    }}>
                      {analysis.portfolioForecast}
                    </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>

            {/* MODEL INFO */}
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              mt="0.75rem"
              pt="0.5rem"
              sx={{ borderTop: `1px solid ${COLORS.glassBorder}` }}
            >
              <Typography sx={{
                fontSize:      "8px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
              }}>
                {analysis.provider === "none"
                  ? "MOCK — SET AI_PROVIDER IN .ENV"
                  : `${analysis.provider?.toUpperCase()} · ${analysis.model}`
                }
              </Typography>
              {analysis.confidence > 0 && (
                <Typography sx={{
                  fontSize:      "8px",
                  color:         COLORS.textDim,
                  fontFamily:    FONTS.mono,
                }}>
                  {Math.round(analysis.confidence * 100)}% confidence
                </Typography>
              )}
              <Button
                size="small"
                onClick={() => setEnabled(false)}
                sx={{
                  fontSize:      "8px",
                  color:         COLORS.textDim,
                  textTransform: "none",
                  fontFamily:    FONTS.mono,
                  minWidth:      "auto",
                  px:            "6px",
                }}
              >
                Refresh
              </Button>
            </Box>
          </motion.div>
        </AnimatePresence>
      ) : null}
    </Box>
  );
};

export default AiAnalysisPanel;