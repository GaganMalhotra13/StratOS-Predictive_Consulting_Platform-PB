import logger from "../config/logger.js";

class AppError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.status     = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;
    this.errors     = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

const handleCastError = (err) =>
  new AppError(`Invalid ${err.path}: ${err.value}`, 400);

const handleDuplicateKey = (err) => {
  const value = err.errmsg?.match(/(["'])(\\?.)*?\1/)?.[0];
  return new AppError(
    `Duplicate value ${value}. Please use a different value.`,
    400
  );
};

const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((e) => ({
    field:   e.path,
    message: e.message,
  }));
  return new AppError("Validation failed", 422, errors);
};

const handleJWTError = () =>
  new AppError("Invalid token. Please log in again.", 401);

const handleJWTExpired = () =>
  new AppError("Token expired. Please log in again.", 401);

const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    status:  err.status,
    message: err.message,
    errors:  err.errors,
    stack:   err.stack,
    error:   err,
  });
};

const sendErrorProd = (err, res) => {
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status:  err.status,
      message: err.message,
      errors:  err.errors || [],
    });
  } else {
    logger.error("Non-operational error", err);
    res.status(500).json({
      status:  "error",
      message: "Something went wrong. Please try again.",
    });
  }
};

export const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status     = err.status     || "error";

  logger.error(`${err.statusCode} — ${err.message}`, {
    url:    req.originalUrl,
    method: req.method,
    ip:     req.ip,
    stack:  err.stack,
  });

  let error = { ...err, message: err.message };

  if (err.name  === "CastError")             error = handleCastError(err);
  if (err.code  === 11000)                   error = handleDuplicateKey(err);
  if (err.name  === "ValidationError")       error = handleValidationError(err);
  if (err.name  === "JsonWebTokenError")     error = handleJWTError();
  if (err.name  === "TokenExpiredError")     error = handleJWTExpired();

  if (process.env.NODE_ENV === "development") {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

export { AppError };