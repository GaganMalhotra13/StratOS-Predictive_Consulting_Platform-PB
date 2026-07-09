import { AppError } from "./errorHandler.js";

/**
 * Scopes every request to the authenticated user's orgId.
 * Must run AFTER the protect middleware so req.user is available.
 *
 * This is the architectural gate for multi-tenancy —
 * every controller reads req.orgId instead of trusting
 * anything from req.body or req.params.
 *
 * Future: when multi-org support is needed, this middleware
 * can be extended to validate cross-org access tokens.
 */
export const scopeToOrg = (req, res, next) => {
  if (!req.user?.orgId) {
    return next(new AppError("Organisation context missing", 401));
  }
  req.orgId = req.user.orgId;
  next();
};

/**
 * Validates that a resource's orgId matches the request orgId.
 * Use inside controllers after fetching a document to prevent
 * cross-org data leaks via ID enumeration attacks.
 */
export const assertSameOrg = (resource, req, next) => {
  if (!resource) return next(new AppError("Resource not found", 404));
  if (resource.orgId !== req.orgId) {
    return next(new AppError("Resource not found", 404));
    // Intentional 404 not 403 — do not confirm existence
  }
};