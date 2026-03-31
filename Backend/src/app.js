import express from "express";
import cors from "cors";

import { config } from "./config.js";
import { AppError } from "./lib/app-error.js";
import { auditRouter } from "./routes/audit-routes.js";
import { authRouter } from "./routes/auth-routes.js";
import { prescriptionRouter } from "./routes/prescription-routes.js";
import { professionalRouter } from "./routes/professional-routes.js";

export const app = express();

app.use(
  cors({
    origin: config.frontendOrigin,
    credentials: false,
  }),
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRouter);
app.use("/api/professionals", professionalRouter);
app.use("/api/prescriptions", prescriptionRouter);
app.use("/api/audit-logs", auditRouter);

app.use((_req, _res, next) => {
  next(new AppError(404, "Route not found"));
});

app.use((error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    message: error.message || "Unexpected server error",
    details: error.details || null,
  });
});
