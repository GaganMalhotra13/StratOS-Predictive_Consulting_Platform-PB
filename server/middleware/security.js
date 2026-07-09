import rateLimit from "express-rate-limit";
import { AppError } from "./errorHandler.js";
import logger from "../config/logger.js";

/**
 * Sanitizes MongoDB operators from request body/query/params.
 * Prevents NoSQL injection attacks like:
 * { "email": { "$gt": "" }, "password": { "$gt": "" } }
 */
export const sanitizeInput = (req, res, next) => {
  const sanitize = (obj) => {
    if (!obj || typeof obj !== "object") return obj;
    for (const key of Object.keys(obj)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete obj[key];
        logger.warn("Blocked potential NoSQL injection", {
          key,
          ip:  req.ip,
          url: req.originalUrl,
        });
      } else if (typeof obj[key] === "object") {
        sanitize(obj[key]);
      }
    }
    return obj;
  };

  req.body   = sanitize(req.body);
  req.query  = sanitize(req.query);
  req.params = sanitize(req.params);
  next();
};

/**
 * Prevents parameter pollution attacks.
 * Takes the last value if a param is provided multiple times.
 */
export const preventParamPollution = (req, res, next) => {
  const clean = (obj) => {
    if (!obj) return obj;
    const result = {};
    for (const key of Object.keys(obj)) {
      result[key] = Array.isArray(obj[key])
        ? obj[key][obj[key].length - 1]
        : obj[key];
    }
    return result;
  };
  req.query = clean(req.query);
  next();
};

/**
 * Request size guard — blocks unusually large payloads
 * before they hit any controller logic.
 */
export const guardRequestSize = (req, res, next) => {
  const contentLength = parseInt(req.headers["content-length"] || "0");
  const MAX_BYTES     = 10 * 1024; // 10KB

  if (contentLength > MAX_BYTES) {
    return next(new AppError("Request payload too large", 413));
  }
  next();
};

/**
 * Logs all 4xx and 5xx responses for audit trail.
 */
export const auditLog = (req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const level    = res.statusCode >= 500
      ? "error"
      : res.statusCode >= 400
      ? "warn"
      : "info";

    logger[level](`${req.method} ${req.originalUrl}`, {
      status:   res.statusCode,
      duration: `${duration}ms`,
      ip:       req.ip,
      user:     req.user?._id || "anonymous",
      org:      req.orgId    || "none",
    });
  });
  next();
};