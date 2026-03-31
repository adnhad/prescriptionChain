import { authService } from "../services/auth-service.js";
import { AppError } from "../lib/app-error.js";

export function requireAuth(req, _res, next) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!token) {
    return next(new AppError(401, "Authentication required"));
  }

  req.user = authService.verifyToken(token);
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "You are not allowed to perform this action"));
    }

    next();
  };
}
