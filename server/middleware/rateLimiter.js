import rateLimit from "express-rate-limit";
import logger from "../config/logger.js";

const createLimiter = (options) =>
  rateLimit({
    windowMs:        options.windowMs || parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
    max:             options.max,
    message: {
      status:  "error",
      message: options.message || "Too many requests. Please try again later.",
    },
    standardHeaders: true,
    legacyHeaders:   false,
    handler: (req, res, next, options) => {
      logger.warn(`Rate limit exceeded`, {
        ip:  req.ip,
        url: req.originalUrl,
      });
      res.status(429).json(options.message);
    },
  });

// Global limiter
export const globalLimiter = createLimiter({
  max:     parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: "Too many requests from this IP. Try again in 15 minutes.",
});

// Strict auth limiter
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max:      parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  message:  "Too many login attempts. Try again in 15 minutes.",
});

// Write operation limiter
export const writeLimiter = createLimiter({
  windowMs: 60 * 1000,
  max:      30,
  message:  "Too many write operations. Slow down.",
});