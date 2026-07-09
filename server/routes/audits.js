import express from "express";
import {
  getAudits,
  createAudit,
  updateAudit,
  resolveAudit,
  deleteAudit,
  getRecoveryStats,getAuditRecommendation,
} from "../controllers/audits.js";
import {
  validateCreateAudit,
  validateResolveAudit,
  validatePagination,
} from "../middleware/validate.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { writeLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(protect);

router.get ("/recovery-stats",                     getRecoveryStats);
router.get ("/",               validatePagination, getAudits);
router.get ("/:id/recommendation", getAuditRecommendation);
router.post("/",               writeLimiter,
                               validateCreateAudit, createAudit);
router.put ("/:id",            writeLimiter,        updateAudit);
router.put ("/:id/resolve",    writeLimiter,
                               validateResolveAudit, resolveAudit);
router.delete("/:id",         restrictTo("admin", "analyst"), deleteAudit);

export default router;