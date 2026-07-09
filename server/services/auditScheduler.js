import cron from "node-cron";
import AuditLog from "../models/AuditLog.js";
import { createNotification } from "./notificationService.js";
import { AUDIT } from "../config/thresholds.js";
import logger from "../config/logger.js";

/**
 * Checks for overdue audits and fires notifications
 * Runs every day at 09:00
 * AI-ready: future phases can replace this with
 * an AI-driven scheduling service
 */
export const startAuditScheduler = () => {
  cron.schedule("0 9 * * *", async () => {
    logger.info("Audit scheduler running — checking for overdue audits");

    try {
      const overdueDate = new Date(
        Date.now() - AUDIT.OVERDUE_DAYS * 24 * 60 * 60 * 1000
      );

      const overdueAudits = await AuditLog.find({
        status:    { $in: ["Pending", "In Progress"] },
        createdAt: { $lt: overdueDate },
      }).populate("linkedNodeId", "targetEntity orgId");

      let notificationsCreated = 0;

      for (const audit of overdueAudits) {
        // Check if overdue notification already exists
        const existing = await import("../models/Notification.js")
          .then(({ default: Notification }) =>
            Notification.findOne({
              linkedAuditId: audit._id,
              type:          "AuditOverdue",
              isRead:        false,
            })
          );

        if (!existing && audit.linkedNodeId) {
          await createNotification({
            orgId:         audit.linkedNodeId.orgId,
            type:          "AuditOverdue",
            linkedNodeId:  audit.linkedNodeId._id,
            linkedAuditId: audit._id,
            linkedNodeName: audit.linkedNodeId.targetEntity,
            message: `Audit "${audit.title}" for ${audit.linkedNodeId.targetEntity} has been open for over ${AUDIT.OVERDUE_DAYS} days without resolution.`,
            severity: "high",
            metadata: { auditId: audit._id, daysOpen: AUDIT.OVERDUE_DAYS },
          });
          notificationsCreated++;
        }
      }

      logger.info(
        `Audit scheduler complete — ${notificationsCreated} overdue notifications created`
      );
    } catch (error) {
      logger.error(`Audit scheduler error: ${error.message}`);
    }
  });

  logger.info("Audit scheduler started — daily check at 09:00");
};