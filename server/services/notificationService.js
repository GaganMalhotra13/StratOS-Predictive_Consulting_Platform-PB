import Notification from "../models/Notification.js";
import logger from "../config/logger.js";

/**
 * Central service for all notification creation
 * Single place to manage notification logic
 * AI-ready: future phases can hook into this to
 * generate AI-enriched notification messages
 */
export const createNotification = async ({
  orgId,
  type,
  linkedNodeId,
  linkedAuditId,
  linkedNodeName,
  message,
  severity = "info",
  metadata = {},
}) => {
  try {
    const notification = await Notification.create({
      orgId,
      type,
      linkedNodeId,
      linkedAuditId,
      linkedNodeName,
      message,
      severity,
      metadata,
    });

    logger.info(`Notification created: ${type} for ${linkedNodeName}`);
    return notification;
  } catch (error) {
    // Non-critical — log but do not throw
    // Notifications failing should never break the main operation
    logger.error(`Failed to create notification: ${error.message}`, {
      type,
      linkedNodeName,
    });
    return null;
  }
};

export const markAsRead = async (notificationId, orgId) => {
  const n = await Notification.findOneAndUpdate(
    { _id: notificationId, orgId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  return n;
};

export const markAllAsRead = async (orgId) => {
  const result = await Notification.updateMany(
    { orgId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return result;
};

export const getUnreadCount = async (orgId) => {
  return Notification.countDocuments({ orgId, isRead: false });
};