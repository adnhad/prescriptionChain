import crypto from "node:crypto";

import express from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { assert } from "../lib/app-error.js";
import { mergeProfessionalProfile } from "../lib/profile-helpers.js";
import { requireAuth, requireRole } from "../middleware/auth-middleware.js";
import { fabricService } from "../services/fabric-service.js";
import { patientProfileStore } from "../services/patient-profile-store.js";
import { pinataService } from "../services/pinata-service.js";

export const professionalRouter = express.Router();

professionalRouter.use(requireAuth);

professionalRouter.get(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const records = await fabricService.listProfessionals(req.user.identityId);

    const professionals = await Promise.all(
      records.map(async (record) => {
        const profile = record.profileCid
          ? await pinataService.readEncryptedJson(record.profileCid)
          : {};
        return mergeProfessionalProfile(record, profile);
      }),
    );

    res.json(professionals);
  }),
);

professionalRouter.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { role, identityId, fullName, licenseNumber, profile } = req.body;

    assert(role, 400, "role is required");
    assert(identityId, 400, "identityId is required");
    assert(fullName, 400, "fullName is required");
    assert(licenseNumber, 400, "licenseNumber is required");

    const storedProfile = await pinataService.storeEncryptedJson({
      name: `professional-${fullName.replaceAll(" ", "-").toLowerCase()}`,
      payload: {
        ...(profile || {}),
        fullName,
      },
    });

    const created = await fabricService.registerProfessional(
      {
        professionalId: crypto.randomUUID(),
        role,
        identityId,
        fullName,
        licenseNumber,
        profileCid: storedProfile.cid,
        profileHash: storedProfile.hash,
      },
      req.user.identityId,
    );

    res.status(201).json(created);
  }),
);

professionalRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    if (req.user.role === "patient") {
      res.json(await patientProfileStore.get(req.user.identityId));
      return;
    }

    const record = await fabricService.getProfessionalByIdentity(
      req.user.identityId,
      req.user.identityId,
    );
    const offchain = record?.profileCid
      ? await pinataService.readEncryptedJson(record.profileCid)
      : {};

    res.json(mergeProfessionalProfile(record, offchain));
  }),
);

professionalRouter.put(
  "/me",
  asyncHandler(async (req, res) => {
    if (req.user.role === "patient") {
      const saved = await patientProfileStore.set(req.user.identityId, req.body);
      res.json(saved);
      return;
    }

    const record = await fabricService.getProfessionalByIdentity(
      req.user.identityId,
      req.user.identityId,
    );
    assert(record, 404, "Professional profile not found");

    const mergedProfile = {
      ...(record.profileCid ? await pinataService.readEncryptedJson(record.profileCid) : {}),
      ...req.body,
      fullName: record.fullName,
      licenseNumber: record.licenseNumber,
    };

    const stored = await pinataService.storeEncryptedJson({
      name: `professional-${record.professionalId}`,
      payload: mergedProfile,
    });

    const updatedRecord = await fabricService.updateProfessionalProfile(
      record.professionalId,
      stored.cid,
      stored.hash,
      req.user.identityId,
    );

    res.json({
      record: updatedRecord,
      profile: mergeProfessionalProfile(updatedRecord, mergedProfile),
    });
  }),
);

professionalRouter.patch(
  "/:professionalId/status",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { professionalId } = req.params;
    const { status, details } = req.body;

    assert(status, 400, "status is required");

    const updated = await fabricService.updateProfessionalStatus(
      professionalId,
      status,
      details || "",
      req.user.identityId,
    );

    res.json(updated);
  }),
);
