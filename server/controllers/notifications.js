import {
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} from "../services/notificationService.js";
import Notification from "../models/Notification.js";
import { AppError } from "../middleware/errorHandler.js";
import { PAGINATION } from "../config/thresholds.js";

// ── GET /api/notifications ────────────────────────────────────────────────────
export const getNotifications = async (req, res, next) => {
  const {
    page   = PAGINATION.DEFAULT_PAGE,
    limit  = 30,
    type,
    isRead,
  } = req.query;

  const filter = { orgId: req.orgId };
  if (type)              filter.type   = type;
  if (isRead === "true") filter.isRead = true;
  if (isRead === "false") filter.isRead = false;

  const skip = (page - 1) * Math.min(limit, 100);
  const lim  = Math.min(limit, 100);

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ isRead: 1, createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .lean(),
    Notification.countDocuments(filter),
    getUnreadCount(req.orgId),
  ]);

  res.status(200).json({
    status: "success",
    data: {
      notifications,
      total,
      unreadCount,
      page:  parseInt(page),
      pages: Math.ceil(total / lim),
    },
  });
};

// ── PUT /api/notifications/:id/read ──────────────────────────────────────────
export const markNotificationRead = async (req, res, next) => {
  const notification = await markAsRead(req.params.id, req.orgId);
  if (!notification) {
    return next(new AppError("Notification not found", 404));
  }
  res.status(200).json({
    status: "success",
    data:   { notification },
  });
};

// ── PUT /api/notifications/read-all ──────────────────────────────────────────
export const markAllNotificationsRead = async (req, res, next) => {
  const result = await markAllAsRead(req.orgId);
  res.status(200).json({
    status:  "success",
    message: `${result.modifiedCount} notifications marked as read`,
  });
};