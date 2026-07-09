import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError } from "../middleware/errorHandler.js";
import logger from "../config/logger.js";

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  });

const signRefreshToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  });

const createSendToken = (user, statusCode, res) => {
  const token        = signToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  // Cookie options
  const cookieOptions = {
    expires:  new Date(Date.now() + 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  res.cookie("jwt", token, cookieOptions);

  // Remove password from output
  user.password = undefined;

  res.status(statusCode).json({
    status: "success",
    token,
    refreshToken,
    data: {
      user: {
        id:    user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
        orgId: user.orgId,
      },
    },
  });
};

// ── POST /api/auth/register ───────────────────────────────────────────────────
export const register = async (req, res, next) => {
  const { name, email, password, role, orgId } = req.body;

  // Check if email already exists
  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError("Email already registered", 400));
  }

  const user = await User.create({
    name,
    email,
    password,
    role:  role || "analyst",
    orgId: orgId || `org_${Date.now()}`,
  });

  logger.info(`New user registered: ${email} (${user.orgId})`);

  createSendToken(user, 201, res);
};

// ── POST /api/auth/login ──────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  const { email, password } = req.body;

  // Find user with password field
  const user = await User.findOne({ email }).select(
    "+password +loginAttempts +lockUntil"
  );

  if (!user) {
    return next(new AppError("Invalid credentials", 401));
  }

  // Check if account is locked
  if (user.isLocked()) {
    return next(
      new AppError(
        "Account temporarily locked due to too many failed attempts. Try again in 15 minutes.",
        423
      )
    );
  }

  const isPasswordCorrect = await user.comparePassword(password);

  if (!isPasswordCorrect) {
    await user.incrementLoginAttempts();
    logger.warn(`Failed login attempt for ${email}`, { ip: req.ip });
    return next(new AppError("Invalid credentials", 401));
  }

  // Reset login attempts on success
  await user.updateOne({
    $set:   { loginAttempts: 0, lastLogin: new Date() },
    $unset: { lockUntil: 1 },
  });

  logger.info(`User logged in: ${email}`);

  createSendToken(user, 200, res);
};

// ── POST /api/auth/refresh ────────────────────────────────────────────────────
export const refreshToken = async (req, res, next) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    return next(new AppError("Refresh token required", 400));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      return next(new AppError("Invalid refresh token", 401));
    }

    const newToken = signToken(user._id);

    res.status(200).json({
      status: "success",
      token:  newToken,
    });
  } catch (error) {
    return next(new AppError("Invalid or expired refresh token", 401));
  }
};

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
export const logout = (req, res) => {
  res.cookie("jwt", "loggedout", {
    expires:  new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ status: "success", message: "Logged out" });
};

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  res.status(200).json({
    status: "success",
    data: {
      user: {
        id:        req.user._id,
        name:      req.user.name,
        email:     req.user.email,
        role:      req.user.role,
        orgId:     req.user.orgId,
        lastLogin: req.user.lastLogin,
      },
    },
  });
};