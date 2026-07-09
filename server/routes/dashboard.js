import express from "express";
import {
  getDashboardStats,
  getActivityFeed,
  getHealthTrend,
  getBreakdownData,
  getAiAnalysis,
} from "../controllers/dashboard.js";
import { protect } from "../middleware/auth.js";
import { validatePagination } from "../middleware/validate.js";

const router = express.Router();

router.use(protect);

router.get("/stats",        getDashboardStats);
router.get("/activity",     validatePagination, getActivityFeed);
router.get("/health-trend", getHealthTrend);
router.get("/breakdown",    getBreakdownData);
router.get("/ai-analysis",  getAiAnalysis);

export default router;