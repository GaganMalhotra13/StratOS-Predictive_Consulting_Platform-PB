import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError } from "./errorHandler.js";
import logger from "../config/logger.js";

export const protect = async (req, res, next) => {
  try {
    // 1. Get token
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return next(new AppError("Not authenticated. Please log in.", 401));
    }

    // 2. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Check user still exists
    const user = await User.findById(decoded.id).select("+passwordChangedAt");
    if (!user) {
      return next(new AppError("User no longer exists.", 401));
    }

    // 4. Check if account is active
    if (!user.isActive) {
      return next(new AppError("Account has been deactivated.", 401));
    }

    // 5. Check if password changed after token issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return next(
        new AppError("Password recently changed. Please log in again.", 401)
      );
    }

    // 6. Attach user and orgId to request
    req.user  = user;
    req.orgId = user.orgId;
    next();
  } catch (error) {
    next(new AppError("Authentication failed.", 401));
  }
};

export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(
      new AppError("You do not have permission for this action.", 403)
    );
  }
  next();
};

export const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) {
        req.user  = user;
        req.orgId = user.orgId;
      }
    }
  } catch (_) {
    // optional — proceed without auth
  }
  next();
};