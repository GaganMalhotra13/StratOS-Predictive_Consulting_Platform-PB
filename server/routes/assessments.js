import express from "express";
import {
  getAssessments,
  getCorruptNodes,
  getAssessmentById,
  getAssessmentHistory,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  compareAssessments,
  getRiskMatrixData,
  getAssessmentInsight,
} from "../controllers/assessments.js";
import {
  validateCreateAssessment,
  validateUpdateAssessment,
  validatePagination,
} from "../middleware/validate.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { writeLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// All routes protected
router.use(protect);

// Special routes first (before /:id)
router.get("/compare",      validatePagination, compareAssessments);
router.get("/corrupt",                          getCorruptNodes);
router.get("/risk-matrix",                      getRiskMatrixData);

// CRUD
router.get  ("/",           validatePagination, getAssessments);
router.post ("/",           writeLimiter,
                            validateCreateAssessment, createAssessment);
router.get  ("/:id",                            getAssessmentById);
router.put  ("/:id",        writeLimiter,
                            validateUpdateAssessment, updateAssessment);
router.delete("/:id",       restrictTo("admin", "analyst"), deleteAssessment);

// Sub-resources
router.get  ("/:id/history",                    getAssessmentHistory);
router.get  ("/:id/insight",                    getAssessmentInsight);

export default router;