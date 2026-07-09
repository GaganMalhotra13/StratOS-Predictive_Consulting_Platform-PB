import React from "react";
import {
  AppBar, Badge, Box, IconButton,
  InputBase, Toolbar, Typography, Tooltip,
} from "@mui/material";
import {
  DarkModeOutlined, MenuOutlined,
  NotificationsOutlined, SearchOutlined,
  LogoutOutlined,
} from "@mui/icons-material";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { setMode, clearCredentials } from "state/globalSlice";
import { useLogoutMutation } from "state/api";
import FlexBetween from "./FlexBetween";
import { useGetNotificationsQuery } from "state/api";
import { COLORS, FONTS } from "theme/constants";

const Navbar = ({ isSidebarOpen, setIsSidebarOpen }) => {
  const dispatch   = useDispatch();
  const navigate   = useNavigate();
  const user       = useSelector((s) => s.global.user);
  const [logoutApi] = useLogoutMutation();

  const { data: notifications = [] } = useGetNotificationsQuery();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleLogout = async () => {
    try { await logoutApi().unwrap(); } catch (_) {}
    dispatch(clearCredentials());
    navigate("/login");
  };

  return (
    <AppBar
      sx={{
        position:        "static",
        background:      "rgba(15,17,23,0.7)",
        backdropFilter:  "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderBottom:    `1px solid ${COLORS.glassBorder}`,
        boxShadow:       "none",
      }}
    >
      <Toolbar sx={{ justifyContent: "space-between", py: "0.4rem" }}>

        <FlexBetween gap="1rem">
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <IconButton
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              sx={{ color: COLORS.textSecondary, "&:hover": { color: "#fff" } }}
            >
              <MenuOutlined sx={{ fontSize: 20 }} />
            </IconButton>
          </motion.div>

          <FlexBetween
            sx={{
              backgroundColor: COLORS.glassSurface,
              border:          `1px solid ${COLORS.glassBorder}`,
              borderRadius:    "8px",
              px: "0.75rem", py: "0.3rem", gap: "0.5rem",
              transition: "all 0.2s",
              "&:focus-within": {
                border:          `1px solid ${COLORS.tealBorder}`,
                backgroundColor: COLORS.tealDim,
              },
            }}
          >
            <SearchOutlined sx={{ fontSize: 16, color: COLORS.textDim }} />
            <InputBase
              placeholder="Search entities, audits..."
              sx={{
                fontSize: "12px",
                color:    COLORS.textSecondary,
                width:    "180px",
                "& input::placeholder": { color: COLORS.textDim },
              }}
            />
          </FlexBetween>
        </FlexBetween>

        <FlexBetween gap="0.5rem">

          {/* SYSTEM LIVE */}
          <Box
            sx={{
              display:         "flex",
              alignItems:      "center",
              gap:             "6px",
              px: "0.75rem", py: "0.3rem",
              border:          `1px solid ${COLORS.tealBorder}`,
              borderRadius:    "6px",
              backgroundColor: COLORS.tealDim,
            }}
          >
            <Box sx={{
              width: 6, height: 6, borderRadius: "50%",
              backgroundColor: COLORS.teal,
              animation: "navPulse 2s infinite",
              "@keyframes navPulse": {
                "0%, 100%": { opacity: 1 },
                "50%":      { opacity: 0.3 },
              },
            }} />
            <Typography sx={{
              fontSize:       "10px",
              color:          COLORS.teal,
              fontFamily:     FONTS.mono,
              letterSpacing:  "0.08em",
            }}>
              SYSTEM LIVE
            </Typography>
          </Box>

          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <IconButton
              onClick={() => dispatch(setMode())}
              sx={{ color: COLORS.textSecondary, "&:hover": { color: "#fff" } }}
            >
              <DarkModeOutlined sx={{ fontSize: 18 }} />
            </IconButton>
          </motion.div>

          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <IconButton
              onClick={() => navigate("/notifications")}
              sx={{ color: COLORS.textSecondary, "&:hover": { color: "#fff" } }}
            >
              <Badge
                badgeContent={unreadCount}
                sx={{
                  "& .MuiBadge-badge": {
                    backgroundColor: COLORS.red,
                    color:           "#fff",
                    fontSize:        "9px",
                    minWidth:        "16px",
                    height:          "16px",
                  },
                }}
              >
                <NotificationsOutlined sx={{ fontSize: 18 }} />
              </Badge>
            </IconButton>
          </motion.div>

          {/* USER PILL */}
          {user && (
            <Box sx={{
              display:         "flex",
              alignItems:      "center",
              gap:             "8px",
              px: "0.75rem", py: "0.3rem",
              border:          `1px solid ${COLORS.glassBorder}`,
              borderRadius:    "6px",
              backgroundColor: COLORS.glassSurface,
            }}>
              <Box sx={{
                width:           24,
                height:          24,
                borderRadius:    "50%",
                backgroundColor: COLORS.tealDim,
                border:          `1px solid ${COLORS.tealBorder}`,
                display:         "flex",
                alignItems:      "center",
                justifyContent:  "center",
              }}>
                <Typography sx={{
                  fontSize:   "9px",
                  fontWeight: 600,
                  color:      COLORS.teal,
                  fontFamily: FONTS.mono,
                }}>
                  {user.name?.charAt(0).toUpperCase()}
                </Typography>
              </Box>
              <Typography sx={{
                fontSize:  "12px",
                color:     COLORS.textSecondary,
                fontWeight: 500,
                maxWidth:  "100px",
                overflow:  "hidden",
                textOverflow: "ellipsis",
                whiteSpace:   "nowrap",
              }}>
                {user.name}
              </Typography>
            </Box>
          )}

          <Tooltip title="Logout">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <IconButton
                onClick={handleLogout}
                sx={{ color: COLORS.textSecondary, "&:hover": { color: COLORS.red } }}
              >
                <LogoutOutlined sx={{ fontSize: 18 }} />
              </IconButton>
            </motion.div>
          </Tooltip>

        </FlexBetween>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;