import express from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { assert } from "../lib/app-error.js";
import { requireAuth, requireRole } from "../middleware/auth-middleware.js";
import { fabricService } from "../services/fabric-service.js";
import { prescriptionService } from "../services/prescription-service.js";

export const prescriptionRouter = express.Router();

prescriptionRouter.use(requireAuth);

prescriptionRouter.get(
  "/mine",
  asyncHandler(async (req, res) => {
    const records =
      req.user.role === "doctor"
        ? await fabricService.getDoctorPrescriptions(req.user.identityId, req.user.identityId)
        : req.user.role === "patient"
        ? await fabricService.getPatientPrescriptions(req.user.identityId, req.user.identityId)
        : req.user.role === "pharmacist"
        ? await fabricService.getPharmacistPrescriptions(req.user.identityId, req.user.identityId)
        : [];

    const summaries = await Promise.all(
      records.map((record) => prescriptionService.buildPrescriptionSummary(record)),
    );

    res.json(summaries);
  }),
);

prescriptionRouter.post(
  "/",
  requireRole("doctor"),
  asyncHandler(async (req, res) => {
    const { payload } = req.body;
    assert(payload, 400, "payload is required");

    const created = await prescriptionService.createPrescription({
      actor: req.user,
      payload,
    });

    res.status(201).json(created);
  }),
);

prescriptionRouter.get(
  "/:prescriptionId",
  asyncHandler(async (req, res) => {
    const view = await prescriptionService.getPrescriptionView(
      req.params.prescriptionId,
      req.user.identityId,
    );

    const isOwner =
      req.user.role === "admin" ||
      req.user.identityId === view.doctorIdentity ||
      req.user.identityId === view.patientIdentity ||
      req.user.identityId === view.pharmacistIdentity ||
      req.user.role === "pharmacist";

    assert(isOwner, 403, "You are not allowed to view this prescription");

    res.json(view);
  }),
);

prescriptionRouter.post(
  "/:prescriptionId/dispense",
  requireRole("pharmacist"),
  asyncHandler(async (req, res) => {
    const updated = await fabricService.markPrescriptionUsed(
      req.params.prescriptionId,
      req.user.identityId,
    );

    res.json(updated);
  }),
);
