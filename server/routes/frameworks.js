import express from "express";
import {
  getFrameworks,
  getBenchmarkSuggestions,
} from "../controllers/frameworks.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/",                              getFrameworks);
router.get("/:type/benchmark-suggestions",    getBenchmarkSuggestions);

export default router;