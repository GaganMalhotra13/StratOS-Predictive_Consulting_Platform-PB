import "express-async-errors";
import express       from "express";
import helmet        from "helmet";
import cors          from "cors";
import morgan        from "morgan";
import dotenv        from "dotenv";
import cookieParser  from "cookie-parser";

import connectDB          from "./config/db.js";
import logger             from "./config/logger.js";
import { AppError }       from "./middleware/errorHandler.js";
import { errorHandler }   from "./middleware/errorHandler.js";
import { globalLimiter }  from "./middleware/rateLimiter.js";
import {
  sanitizeInput,
  preventParamPollution,
  guardRequestSize,
  auditLog,
}                         from "./middleware/security.js";
import { startAuditScheduler } from "./services/auditScheduler.js";

import authRoutes         from "./routes/auth.js";
import assessmentRoutes   from "./routes/assessments.js";
import auditRoutes        from "./routes/audits.js";
import dashboardRoutes    from "./routes/dashboard.js";
import notificationRoutes from "./routes/notifications.js";
import frameworkRoutes    from "./routes/frameworks.js";
import benchmarkRoutes    from "./routes/benchmarks.js";
import { validateEnv } from "./config/validateEnv.js";

dotenv.config();

validateEnv();
const app = express();

// ── Security headers ──────────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy:     false,
  hsts: {
    maxAge:            31536000,
    includeSubDomains: true,
    preload:           true,
  },
}));

// ── CORS ──────────────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (Postman, mobile apps)
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials:    true,
  methods:        ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(cookieParser());

// ── Security middleware chain ─────────────────────────────────────────────────
app.use(guardRequestSize);
app.use(sanitizeInput);
app.use(preventParamPollution);

// ── Logging ───────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined", {
    stream: { write: (msg) => logger.info(msg.trim()) },
  }));
}

// ── Audit logging ─────────────────────────────────────────────────────────────
app.use(auditLog);

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use("/api", globalLimiter);

// ── Health check (public, no auth) ───────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    status:  "ok",
    service: "StratOS API",
    version: "1.0.0",
    env:     process.env.NODE_ENV,
    time:    new Date().toISOString(),
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    time:   new Date().toISOString(),
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth",          authRoutes);
app.use("/api/assessments",   assessmentRoutes);
app.use("/api/audits",        auditRoutes);
app.use("/api/dashboard",     dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/frameworks",    frameworkRoutes);
app.use("/api/benchmarks",    benchmarkRoutes);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.all("*", (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5001;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    logger.info(
      `StratOS API — port ${PORT} [${process.env.NODE_ENV}]`
    );
  });
  if (process.env.NODE_ENV !== "test") {
    startAuditScheduler();
  }
};

startServer().catch((err) => {
  logger.error(`Server start failed: ${err.message}`);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  process.exit(1);
});