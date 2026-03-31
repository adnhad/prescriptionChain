import express from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { requireAuth, requireRole } from "../middleware/auth-middleware.js";
import { fabricService } from "../services/fabric-service.js";

export const auditRouter = express.Router();

auditRouter.use(requireAuth, requireRole("admin"));

auditRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const logs = await fabricService.getAuditLogs(_req.user.identityId);
    res.json(logs);
  }),
);
