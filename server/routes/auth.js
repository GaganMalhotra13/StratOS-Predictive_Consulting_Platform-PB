import express from "express";
import {
  register, login, refreshToken,
  logout, getMe,
} from "../controllers/auth.js";
import {
  validateRegister,
  validateLogin,
} from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", authLimiter, validateRegister, register);
router.post("/login",    authLimiter, validateLogin,    login);
router.post("/refresh",  authLimiter,                   refreshToken);
router.post("/logout",                                  logout);
router.get ("/me",       protect,                       getMe);

export default router;