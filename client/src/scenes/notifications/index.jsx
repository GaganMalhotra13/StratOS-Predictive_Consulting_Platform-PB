import React, { useState } from "react";
import { Box, Typography, Button, CircularProgress } from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} from "state/api";
import Header      from "components/Header";
import FlexBetween from "components/FlexBetween";
import { COLORS, FONTS, MOTION, NOTIFICATION_CONFIG } from "theme/constants";

// getNotifications transformResponse: (res) => res.data.notifications
// Notification shape: { _id, type, message, linkedNodeName, linkedNodeId,
//                       severity, isRead, readAt, createdAt }

const FILTER_OPTIONS = [
  { key: "all",                label: "All"        },
  { key: "CorruptionDetected", label: "Corrupt"    },
  { key: "Resolved",           label: "Resolved"   },
  { key: "ScoreDrop",          label: "Score drop" },
  { key: "AuditOverdue",       label: "Overdue"    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Single notification card
// ─────────────────────────────────────────────────────────────────────────────
const NotifCard = ({ notif, onRead, index }) => {
  const navigate = useNavigate();
  const cfg      = NOTIFICATION_CONFIG[notif.type] || NOTIFICATION_CONFIG.ScoreDrop;
  const isUnread = !notif.isRead;

  const handleAction = (e) => {
    e.stopPropagation();
    onRead(notif._id);
    if (notif.type === "CorruptionDetected") {
      // Route to audits with the node pre-selected so create dialog auto-opens
      navigate("/audits", {
        state: {
          preselectedNode: {
            _id:          notif.linkedNodeId,
            targetEntity: notif.linkedNodeName,
          },
        },
      });
    } else if (notif.type === "Resolved") {
      navigate("/nodes");
    } else {
      navigate("/nodes");
    }
  };

  return (
    <motion.div
      initial={MOTION.fadeUp.initial}
      animate={MOTION.fadeUp.animate}
      exit={{ opacity: 0, x: -10 }}
      transition={MOTION.stagger(index)}
      layout
    >
      <Box
        onClick={() => isUnread && onRead(notif._id)}
        sx={{
          borderRadius: "10px",
          border: `1px solid ${isUnread ? cfg.border : COLORS.glassBorder}`,
          backgroundColor: isUnread ? cfg.bg : COLORS.glassSurface,
          backdropFilter: "blur(8px)",
          p: "1rem 1.2rem",
          mb: "0.6rem",
          cursor: isUnread ? "pointer" : "default",
          transition: "all 0.18s",
          position: "relative",
          overflow: "hidden",
          "&:hover": isUnread ? {
            borderColor: cfg.color + "44",
            boxShadow: `0 0 14px ${cfg.color}08`,
          } : {},
        }}
      >
        {/* Unread left-strip */}
        {isUnread && (
          <Box sx={{
            position: "absolute", left: 0, top: 0, bottom: 0,
            width: "3px",
            background: `linear-gradient(180deg, ${cfg.color}, transparent)`,
            borderRadius: "3px 0 0 3px",
          }} />
        )}

        <FlexBetween mb="5px">
          <Box display="flex" alignItems="center" gap="8px" flexWrap="wrap">
            {/* Type badge */}
            <Box sx={{
              px: "7px", py: "2px", borderRadius: "4px",
              border: `1px solid ${cfg.border}`, backgroundColor: cfg.bg,
            }}>
              <Typography sx={{
                fontSize: "8px", fontWeight: 700, color: cfg.color,
                fontFamily: FONTS.mono, letterSpacing: "0.08em",
              }}>
                {cfg.label}
              </Typography>
            </Box>

            {/* Entity name + unread dot */}
            <Box display="flex" alignItems="center" gap="5px">
              <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#fff" }}>
                {notif.linkedNodeName || "System"}
              </Typography>
              {isUnread && (
                <Box sx={{
                  width: 5, height: 5, borderRadius: "50%",
                  backgroundColor: cfg.color,
                  boxShadow: `0 0 5px ${cfg.color}`,
                }} />
              )}
            </Box>
          </Box>

          <Typography sx={{
            fontSize: "9px", color: COLORS.textDim,
            fontFamily: FONTS.mono, flexShrink: 0,
          }}>
            {new Date(notif.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit", month: "short",
              hour: "2-digit", minute: "2-digit",
            })}
          </Typography>
        </FlexBetween>

        {/* Message */}
        <Typography sx={{
          fontSize: "12px", color: COLORS.textSecondary, lineHeight: 1.6,
          mb: notif.type !== "ScoreDrop" ? "0.6rem" : 0,
        }}>
          {notif.message}
        </Typography>

        {/* Action button — only for actionable types */}
        {(notif.type === "CorruptionDetected" || notif.type === "Resolved") && (
          <Button size="small" onClick={handleAction} sx={{
            fontSize: "10px", textTransform: "none",
            fontFamily: FONTS.mono, letterSpacing: "0.06em",
            color: cfg.color,
            border: `1px solid ${cfg.border}`,
            borderRadius: "5px", px: "10px", py: "3px",
            backgroundColor: cfg.bg,
            "&:hover": { backgroundColor: `${cfg.color}14` },
          }}>
            {notif.type === "CorruptionDetected" ? "Initiate audit →" : "View entity →"}
          </Button>
        )}
      </Box>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
const Notifications = () => {
  const [filter, setFilter] = useState("all");

  // transformResponse: (res) => res.data.notifications
  const { data: notifications = [], isLoading } = useGetNotificationsQuery();
  const [markRead]    = useMarkNotificationReadMutation();
  const [markAllRead] = useMarkAllNotificationsReadMutation();

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Filter by type
  const byType = filter === "all"
    ? notifications
    : notifications.filter(n => n.type === filter);

  // Sort: unread first, then newest first
  const sorted = [...byType].sort((a, b) => {
    if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  return (
    <Box m="1.5rem 2rem">
      {/* Header */}
      <FlexBetween mb="1.5rem">
        <Header
          title="NOTIFICATIONS"
          subtitle={unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
        />
        {unreadCount > 0 && (
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            <Button
              size="small"
              onClick={() => markAllRead()}
              sx={{
                fontSize: "11px", textTransform: "none",
                fontFamily: FONTS.mono, letterSpacing: "0.06em",
                color: COLORS.textSecondary,
                border: `1px solid ${COLORS.glassBorder}`,
                borderRadius: "6px", px: "12px", py: "5px",
                "&:hover": { backgroundColor: COLORS.glassSurface },
              }}
            >
              Mark all read
            </Button>
          </motion.div>
        )}
      </FlexBetween>

      {/* Filter chips */}
      <Box display="flex" gap="0.5rem" mb="1.5rem" flexWrap="wrap">
        {FILTER_OPTIONS.map(({ key, label }) => {
          const count = key === "all"
            ? notifications.length
            : notifications.filter(n => n.type === key).length;
          const isActive = filter === key;
          return (
            <motion.div key={key} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Box
                onClick={() => setFilter(key)}
                sx={{
                  px: "12px", py: "5px", borderRadius: "8px", cursor: "pointer",
                  border: `1px solid ${isActive ? COLORS.tealBorder : COLORS.glassBorder}`,
                  backgroundColor: isActive ? COLORS.tealDim : COLORS.glassSurface,
                  display: "flex", alignItems: "center", gap: "6px",
                  transition: "all 0.18s",
                }}
              >
                <Typography sx={{
                  fontSize: "11px",
                  color: isActive ? COLORS.teal : COLORS.textSecondary,
                  fontWeight: isActive ? 500 : 400,
                  transition: "color 0.18s",
                }}>
                  {label}
                </Typography>
                {count > 0 && (
                  <Typography sx={{
                    fontSize: "9px", fontFamily: FONTS.mono, fontWeight: 600,
                    color: isActive ? COLORS.teal : COLORS.textDim,
                  }}>
                    {count}
                  </Typography>
                )}
              </Box>
            </motion.div>
          );
        })}
      </Box>

      {/* Content */}
      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem">
          <CircularProgress sx={{ color: COLORS.teal }} />
        </Box>
      ) : notifications.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Box sx={{
            mt: "4rem", textAlign: "center", p: "3rem",
            borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`,
            backgroundColor: COLORS.glassSurface,
          }}>
            <Typography sx={{
              fontSize: "11px", color: COLORS.textDim, fontFamily: FONTS.mono,
              letterSpacing: "0.12em", textTransform: "uppercase", mb: "0.5rem",
            }}>
              No notifications yet
            </Typography>
            <Typography sx={{ fontSize: "12px", color: COLORS.textSecondary, lineHeight: 1.6 }}>
              Notifications appear automatically when entities are flagged corrupt,
              audits are resolved, or scores drop significantly.
            </Typography>
          </Box>
        </motion.div>
      ) : sorted.length === 0 ? (
        <Typography sx={{ color: COLORS.textSecondary, mt: "2rem" }}>
          No notifications match this filter.
        </Typography>
      ) : (
        <AnimatePresence mode="popLayout">
          {sorted.map((notif, i) => (
            <NotifCard
              key={notif._id}
              notif={notif}
              index={i}
              onRead={(id) => markRead(id)}
            />
          ))}
        </AnimatePresence>
      )}
    </Box>
  );
};

export default Notifications;