import React, { useState } from "react";
import { Box, Typography, Button, CircularProgress } from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import { useGetAssessmentInsightQuery } from "state/api";
import { COLORS, FONTS } from "theme/constants";

const URGENCY_COLORS = {
  immediate: COLORS.red,
  high:      COLORS.amber,
  medium:    "#8B5CF6",
  low:       COLORS.teal,
};

const AiInsightPanel = ({ nodeId, nodeName }) => {
  const [enabled, setEnabled] = useState(false);

  const { data, isLoading, isFetching } = useGetAssessmentInsightQuery(
    nodeId,
    { skip: !enabled }
  );

  const insight = data?.insight;

  return (
    <Box>
      {!enabled ? (
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          <Button
            fullWidth
            size="small"
            onClick={() => setEnabled(true)}
            sx={{
              fontSize:        "9px",
              textTransform:   "none",
              fontFamily:      FONTS.mono,
              letterSpacing:   "0.08em",
              color:           "#8B5CF6",
              border:          "1px solid rgba(139,92,246,0.25)",
              borderRadius:    "6px",
              py:              "0.4rem",
              backgroundColor: "rgba(139,92,246,0.05)",
              "&:hover": {
                backgroundColor: "rgba(139,92,246,0.1)",
              },
            }}
          >
            ✦ GENERATE AI INSIGHT
          </Button>
        </motion.div>
      ) : (isLoading || isFetching) ? (
        <Box
          display="flex"
          alignItems="center"
          gap="8px"
          py="0.5rem"
        >
          <CircularProgress size={12} sx={{ color: "#8B5CF6" }} />
          <Typography sx={{
            fontSize:      "10px",
            color:         "#8B5CF6",
            fontFamily:    FONTS.mono,
            letterSpacing: "0.08em",
          }}>
            ANALYSING {nodeName?.toUpperCase()}...
          </Typography>
        </Box>
      ) : insight ? (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Box sx={{
              p:               "0.75rem",
              borderRadius:    "8px",
              border:          "1px solid rgba(139,92,246,0.2)",
              backgroundColor: "rgba(139,92,246,0.05)",
            }}>
              {/* HEADER */}
              <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                mb="0.5rem"
              >
                <Box display="flex" alignItems="center" gap="5px">
                  <Typography sx={{
                    fontSize:      "8px",
                    fontWeight:    700,
                    color:         "#8B5CF6",
                    fontFamily:    FONTS.mono,
                    letterSpacing: "0.1em",
                  }}>
                    ✦ AI INSIGHT
                  </Typography>
                  {data?.cached && (
                    <Box sx={{
                      fontSize:        "7px",
                      color:           COLORS.textDim,
                      fontFamily:      FONTS.mono,
                      border:          `1px solid ${COLORS.glassBorder}`,
                      borderRadius:    "3px",
                      px:              "4px",
                      py:              "1px",
                    }}>
                      CACHED
                    </Box>
                  )}
                </Box>

                {/* URGENCY */}
                {insight.urgencyLevel && (
                  <Box sx={{
                    px:              "6px",
                    py:              "1px",
                    borderRadius:    "4px",
                    backgroundColor: `${URGENCY_COLORS[insight.urgencyLevel]}15`,
                    border:          `1px solid ${URGENCY_COLORS[insight.urgencyLevel]}33`,
                  }}>
                    <Typography sx={{
                      fontSize:      "7px",
                      fontWeight:    600,
                      color:         URGENCY_COLORS[insight.urgencyLevel],
                      fontFamily:    FONTS.mono,
                      letterSpacing: "0.08em",
                    }}>
                      {insight.urgencyLevel?.toUpperCase()}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* SUMMARY */}
              <Typography sx={{
                fontSize:   "11px",
                color:      COLORS.textSecondary,
                lineHeight: 1.6,
                mb:         "0.6rem",
              }}>
                {insight.summary}
              </Typography>

              {/* FRAMEWORK INSIGHT */}
              {insight.frameworkInsight && (
                <Typography sx={{
                  fontSize:   "10px",
                  color:      COLORS.textDim,
                  lineHeight: 1.5,
                  mb:         "0.6rem",
                  fontStyle:  "italic",
                }}>
                  {insight.frameworkInsight}
                </Typography>
              )}

              {/* KEY RISKS */}
              {insight.keyRisks?.length > 0 && (
                <Box mb="0.5rem">
                  <Typography sx={{
                    fontSize:      "8px",
                    fontWeight:    600,
                    color:         COLORS.red,
                    fontFamily:    FONTS.mono,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    mb:            "3px",
                  }}>
                    Key risks
                  </Typography>
                  {insight.keyRisks.slice(0, 2).map((risk, i) => (
                    <Box
                      key={i}
                      display="flex"
                      gap="5px"
                      alignItems="flex-start"
                      mb="2px"
                    >
                      <Typography sx={{
                        fontSize: "9px",
                        color:    COLORS.red,
                        mt:       "1px",
                        flexShrink: 0,
                      }}>
                        ▸
                      </Typography>
                      <Typography sx={{
                        fontSize:   "10px",
                        color:      COLORS.textSecondary,
                        lineHeight: 1.4,
                      }}>
                        {risk}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}

              {/* RECOMMENDATIONS */}
              {insight.recommendations?.length > 0 && (
                <Box>
                  <Typography sx={{
                    fontSize:      "8px",
                    fontWeight:    600,
                    color:         COLORS.teal,
                    fontFamily:    FONTS.mono,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    mb:            "3px",
                  }}>
                    Recommended actions
                  </Typography>
                  {insight.recommendations.slice(0, 2).map((rec, i) => (
                    <Box
                      key={i}
                      display="flex"
                      gap="5px"
                      alignItems="flex-start"
                      mb="2px"
                    >
                      <Typography sx={{
                        fontSize:   "9px",
                        color:      COLORS.teal,
                        mt:         "1px",
                        flexShrink: 0,
                      }}>
                        ✓
                      </Typography>
                      <Typography sx={{
                        fontSize:   "10px",
                        color:      COLORS.textSecondary,
                        lineHeight: 1.4,
                      }}>
                        {rec}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}

              {/* CONFIDENCE + MODEL */}
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mt="0.5rem"
                pt="0.4rem"
                sx={{ borderTop: `1px solid ${COLORS.glassBorder}` }}
              >
                <Typography sx={{
                  fontSize:      "8px",
                  color:         COLORS.textDim,
                  fontFamily:    FONTS.mono,
                }}>
                  {insight.provider === "none"
                    ? "MOCK — SET AI_PROVIDER IN .ENV"
                    : `${insight.provider?.toUpperCase()} · ${insight.model}`
                  }
                </Typography>
                {insight.confidence > 0 && (
                  <Typography sx={{
                    fontSize:      "8px",
                    color:         COLORS.textDim,
                    fontFamily:    FONTS.mono,
                  }}>
                    {Math.round(insight.confidence * 100)}% confidence
                  </Typography>
                )}
              </Box>
            </Box>
          </motion.div>
        </AnimatePresence>
      ) : null}
    </Box>
  );
};

export default AiInsightPanel;