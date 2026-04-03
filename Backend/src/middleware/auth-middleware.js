import { authService } from "../services/auth-service.js";
import { AppError } from "../lib/app-error.js";
import { fabricService } from "../services/fabric-service.js";

export async function requireAuth(req, _res, next) {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length)
      : "";

    if (!token) {
      return next(new AppError(401, "Authentication required"));
    }

    const decodedUser = authService.verifyToken(token);

    if (decodedUser.role === "patient") {
      req.user = decodedUser;
      return next();
    }

    const professionalRecord = await fabricService.getProfessionalByIdentity(
      decodedUser.identityId,
      decodedUser.identityId,
    );

    if (!professionalRecord) {
      return next(new AppError(403, "This identity is not registered on the Fabric ledger"));
    }

    if (professionalRecord.role !== decodedUser.role) {
      return next(
        new AppError(403, "This identity is registered with a different professional role"),
      );
    }

    if (professionalRecord.status !== "active") {
      return next(new AppError(403, "This professional account is not active"));
    }

    req.user = {
      ...decodedUser,
      professionalId: professionalRecord.professionalId,
      displayName: professionalRecord.fullName,
      licenseNumber: professionalRecord.licenseNumber,
      status: professionalRecord.status,
    };
    next();
  } catch (error) {
    next(error);
  }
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
