import { body, param, query, validationResult } from "express-validator";
import { AppError } from "./errorHandler.js";
import { FRAMEWORK_TYPES, ENTITY_CATEGORIES } from "../config/thresholds.js";

// Extract and throw validation errors
export const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field:   e.path,
      message: e.msg,
      value:   e.value,
    }));
    return next(new AppError("Validation failed", 422, formatted));
  }
  next();
};

// ── Assessment validators ────────────────────────────────────────────────────
export const validateCreateAssessment = [
  body("targetEntity")
    .trim()
    .notEmpty().withMessage("Entity name is required")
    .isLength({ max: 200 }).withMessage("Entity name max 200 characters")
    .escape(),

  body("category")
    .notEmpty().withMessage("Category is required")
    .isIn(ENTITY_CATEGORIES).withMessage("Invalid category"),

  body("frameworkType")
    .notEmpty().withMessage("Framework type is required")
    .isIn(FRAMEWORK_TYPES).withMessage("Invalid framework type"),

  body("healthScore")
    .notEmpty().withMessage("Health score is required")
    .isFloat({ min: 0, max: 100 }).withMessage("Health score 0-100")
    .toFloat(),

  body("weaknessReasoning")
    .if(body("healthScore").isFloat({ max: 39.99 }))
    .notEmpty().withMessage("Root cause required when health score below 40")
    .isLength({ min: 10, max: 2000 }).withMessage("Root cause 10-2000 characters")
    .escape(),

  body("baseValuation")
    .optional()
    .isFloat({ min: 0 }).withMessage("Valuation must be positive")
    .toFloat(),

  body("urgencyScore")
    .optional()
    .isFloat({ min: 0, max: 100 }).toFloat(),

  body("impactScore")
    .optional()
    .isFloat({ min: 0, max: 100 }).toFloat(),

  body("dimensions")
    .optional()
    .isArray().withMessage("Dimensions must be an array"),

  body("dimensions.*.key")
    .optional()
    .trim()
    .notEmpty().withMessage("Dimension key required")
    .escape(),

  body("dimensions.*.name")
    .optional()
    .trim()
    .notEmpty().withMessage("Dimension name required")
    .escape(),

  body("dimensions.*.score")
    .optional()
    .isFloat({ min: 0, max: 100 }).toFloat(),

  body("dimensions.*.weight")
    .optional()
    .isFloat({ min: 0, max: 1 }).toFloat(),

  body("location")
    .optional()
    .trim()
    .isLength({ max: 100 }).escape(),

  handleValidation,
];

export const validateUpdateAssessment = [
  param("id")
    .isMongoId().withMessage("Invalid assessment ID"),

  body("targetEntity")
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage("Entity name max 200 characters")
    .escape(),

  body("healthScore")
    .optional()
    .isFloat({ min: 0, max: 100 }).withMessage("Health score 0-100")
    .toFloat(),

  body("baseValuation")
    .optional()
    .isFloat({ min: 0 }).withMessage("Valuation must be positive")
    .toFloat(),

  handleValidation,
];

// ── Audit validators ─────────────────────────────────────────────────────────
export const validateCreateAudit = [
  body("linkedNodeId")
    .notEmpty().withMessage("Linked node ID is required")
    .isMongoId().withMessage("Invalid node ID"),

  body("title")
    .trim()
    .notEmpty().withMessage("Audit title is required")
    .isLength({ max: 300 }).withMessage("Title max 300 characters")
    .escape(),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage("Description max 2000 characters")
    .escape(),

  body("priority")
    .optional()
    .isIn(["Critical", "High", "Medium", "Low"])
    .withMessage("Invalid priority"),

  body("projectedRoiRecovery")
    .optional()
    .isFloat({ min: 0 }).withMessage("ROI recovery must be positive")
    .toFloat(),

  body("effortHours")
    .optional()
    .isFloat({ min: 0 }).withMessage("Effort hours must be positive")
    .toFloat(),

  handleValidation,
];

export const validateResolveAudit = [
  param("id")
    .isMongoId().withMessage("Invalid audit ID"),

  body("effectivenessScore")
    .optional()
    .isFloat({ min: 0, max: 100 }).withMessage("Effectiveness score 0-100")
    .toFloat(),

  handleValidation,
];

// ── Auth validators ──────────────────────────────────────────────────────────
export const validateRegister = [
  body("name")
    .trim()
    .notEmpty().withMessage("Name is required")
    .isLength({ max: 100 }).withMessage("Name max 100 characters")
    .escape(),

  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Invalid email format")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 8 }).withMessage("Password minimum 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and number"),

  body("role")
    .optional()
    .isIn(["admin", "analyst", "viewer"])
    .withMessage("Invalid role"),

  handleValidation,
];

export const validateLogin = [
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Invalid email format")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required"),

  handleValidation,
];

// ── Pagination validator ─────────────────────────────────────────────────────
export const validatePagination = [
  query("page")
    .optional()
    .isInt({ min: 1 }).withMessage("Page must be positive integer")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100")
    .toInt(),

  handleValidation,
];