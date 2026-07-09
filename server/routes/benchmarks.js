import express from "express";
import {
  getBenchmarks,
  createBenchmark,
  updateBenchmark,
  deleteBenchmark,
} from "../controllers/benchmarks.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { body } from "express-validator";
import { handleValidation } from "../middleware/validate.js";

const router = express.Router();
router.use(protect);

const validateBenchmark = [
  body("category")
    .notEmpty().withMessage("Category required"),
  body("frameworkType")
    .notEmpty().withMessage("Framework required"),
  body("baselineScore")
    .isFloat({ min: 0, max: 100 })
    .withMessage("Baseline score 0-100")
    .toFloat(),
  handleValidation,
];

router.get  ("/",    getBenchmarks);
router.post ("/",    validateBenchmark, createBenchmark);
router.put  ("/:id", updateBenchmark);
router.delete("/:id", restrictTo("admin"), deleteBenchmark);

export default router;