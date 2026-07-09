import express from "express";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/notifications.js";
import { protect } from "../middleware/auth.js";
import { validatePagination } from "../middleware/validate.js";

const router = express.Router();

router.use(protect);

router.get ("/",           validatePagination, getNotifications);
router.put ("/read-all",                       markAllNotificationsRead);
router.put ("/:id/read",                       markNotificationRead);

export default router;