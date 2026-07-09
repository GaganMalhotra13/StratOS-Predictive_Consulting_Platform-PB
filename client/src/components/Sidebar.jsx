import React, { useEffect, useState } from "react";
import {
  Box, Drawer, IconButton, List, ListItem,
  ListItemButton, ListItemIcon, ListItemText, Typography,
} from "@mui/material";
import {
  ChevronLeft, ChevronRightOutlined,
  DashboardOutlined, NotificationsOutlined,
  PublicOutlined, ReceiptLongOutlined,
  TimelineOutlined, ScatterPlotOutlined,
  PieChartOutlined, HubOutlined,
  BarChartOutlined, CompareArrowsOutlined,
  TrendingUpOutlined, AssessmentOutlined,
} from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import FlexBetween from "./FlexBetween";
import { COLORS, FONTS, MOTION } from "theme/constants";

const NAV_SECTIONS = [
  {
    label: "Operations",
    items: [
      { text: "Command Center",    path: "dashboard",     icon: DashboardOutlined     },
      { text: "Assessment Nodes",  path: "nodes",         icon: HubOutlined           },
      { text: "Diagnostic Ledger", path: "ledger",        icon: ReceiptLongOutlined   },
      { text: "Audit Pipeline",    path: "audits",        icon: AssessmentOutlined    },
      { text: "Notifications",     path: "notifications", icon: NotificationsOutlined },
    ],
  },
  {
    label: "Analytics",
    items: [
      { text: "Health Overview",   path: "charts/overview",    icon: TimelineOutlined      },
      { text: "Risk Matrix",       path: "charts/risk-matrix", icon: ScatterPlotOutlined   },
      { text: "Breakdown",         path: "charts/breakdown",   icon: PieChartOutlined      },
      { text: "Geography",         path: "geography",          icon: PublicOutlined        },
      { text: "Benchmarks",        path: "charts/benchmarks",  icon: BarChartOutlined      },
      { text: "Compare",           path: "charts/compare",     icon: CompareArrowsOutlined },
      { text: "Recovery",          path: "charts/recovery",    icon: TrendingUpOutlined    },
    ],
  },
];

const Sidebar = ({ drawerWidth, isSidebarOpen, setIsSidebarOpen, isNonMobile }) => {
  const { pathname } = useLocation();
  const navigate     = useNavigate();
  const [active, setActive] = useState("");

  useEffect(() => {
    setActive(pathname.substring(1));
  }, [pathname]);

  return (
    <Box component="nav">
      {isSidebarOpen && (
        <Drawer
          open={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          variant="persistent"
          anchor="left"
          sx={{
            width:                          drawerWidth,
            "& .MuiDrawer-paper": {
              color:           "#fff",
              backgroundColor: "#0B0D12",
              boxSizing:       "border-box",
              borderRight:     `1px solid ${COLORS.glassBorder}`,
              width:           drawerWidth,
            },
          }}
        >
          <Box width="100%" height="100%" display="flex" flexDirection="column">
            {/* Brand */}
            <Box p="1.4rem 1.6rem 1rem">
              <FlexBetween>
                <Box>
                  <Typography
                    sx={{
                      fontFamily:    FONTS.display,
                      fontSize:      "1.35rem",
                      fontWeight:    800,
                      letterSpacing: "-0.03em",
                      color:         "#fff",
                      lineHeight:    1,
                    }}
                  >
                    Strat
                    <span style={{ color: COLORS.teal }}>OS</span>
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily:    FONTS.mono,
                      fontSize:      "8px",
                      fontWeight:    600,
                      letterSpacing: "0.18em",
                      color:         COLORS.textDim,
                      textTransform: "uppercase",
                      mt:            "2px",
                    }}
                  >
                    APR Intelligence
                  </Typography>
                </Box>

                {!isNonMobile && (
                  <IconButton onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    sx={{ color: COLORS.textDim }}>
                    <ChevronLeft />
                  </IconButton>
                )}
              </FlexBetween>
            </Box>

            {/* Divider */}
            <Box sx={{ height: "1px", backgroundColor: COLORS.glassBorder, mx: "1.2rem", mb: "0.5rem" }} />

            {/* Nav sections */}
            <Box flex={1} overflow="auto" px="0.8rem">
              {NAV_SECTIONS.map(({ label, items }) => (
                <Box key={label} mb="0.5rem">
                  {/* Section label */}
                  <Typography
                    sx={{
                      fontFamily:    FONTS.sans,
                      fontSize:      "9px",
                      fontWeight:    600,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color:         COLORS.textMuted,
                      px:            "0.75rem",
                      py:            "0.6rem",
                      display:       "block",
                    }}
                  >
                    {label}
                  </Typography>

                  <List disablePadding>
                    {items.map(({ text, path, icon: Icon }) => {
                      const isActive = active === path;
                      return (
                        <ListItem key={text} disablePadding sx={{ mb: "1px" }}>
                          <motion.div style={{ width: "100%" }} whileHover={{ x: 1 }} transition={{ duration: 0.15 }}>
                            <ListItemButton
                              onClick={() => { navigate(`/${path}`); setActive(path); }}
                              sx={{
                                borderRadius:    "8px",
                                py:              "0.45rem",
                                px:              "0.75rem",
                                backgroundColor: isActive ? "rgba(0,255,209,0.07)" : "transparent",
                                position:        "relative",
                                overflow:        "hidden",
                                transition:      "background-color 0.18s",
                                "&:hover": {
                                  backgroundColor: isActive
                                    ? "rgba(0,255,209,0.1)"
                                    : "rgba(255,255,255,0.04)",
                                },
                              }}
                            >
                              {/* Active indicator */}
                              {isActive && (
                                <Box sx={{
                                  position:        "absolute",
                                  left:            0, top: "20%", bottom: "20%",
                                  width:           "2.5px",
                                  borderRadius:    "0 2px 2px 0",
                                  backgroundColor: COLORS.teal,
                                  boxShadow:       `0 0 6px ${COLORS.teal}`,
                                }} />
                              )}

                              <ListItemIcon sx={{ minWidth: "32px" }}>
                                <Icon sx={{
                                  fontSize: 17,
                                  color:    isActive ? COLORS.teal : COLORS.textDim,
                                  transition: "color 0.18s",
                                }} />
                              </ListItemIcon>

                              <ListItemText
                                primary={text}
                                primaryTypographyProps={{
                                  sx: {
                                    fontFamily:  FONTS.sans,
                                    fontSize:    "12.5px",
                                    fontWeight:  isActive ? 600 : 400,
                                    color:       isActive ? "#fff" : COLORS.textSecondary,
                                    transition:  "color 0.18s, font-weight 0.18s",
                                    letterSpacing: "0.005em",
                                  },
                                }}
                              />
                            </ListItemButton>
                          </motion.div>
                        </ListItem>
                      );
                    })}
                  </List>
                </Box>
              ))}
            </Box>

            {/* Bottom — system status */}
            <Box
              p="1rem 1.6rem 1.4rem"
              sx={{ borderTop: `1px solid ${COLORS.glassBorder}` }}
            >
              <Box display="flex" alignItems="center" gap="7px">
                <Box sx={{
                  width: 6, height: 6, borderRadius: "50%",
                  backgroundColor: COLORS.teal,
                  boxShadow: `0 0 6px ${COLORS.teal}`,
                  animation: "livePulse 2.5s infinite",
                  "@keyframes livePulse": {
                    "0%,100%": { opacity: 1 },
                    "50%":     { opacity: 0.4 },
                  },
                }} />
                <Typography sx={{
                  fontFamily:    FONTS.mono,
                  fontSize:      "9px",
                  fontWeight:    700,
                  letterSpacing: "0.12em",
                  color:         COLORS.teal,
                  textTransform: "uppercase",
                }}>
                  System live
                </Typography>
              </Box>
            </Box>
          </Box>
        </Drawer>
      )}
    </Box>
  );
};

export default Sidebar;