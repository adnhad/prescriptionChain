import express from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { assert } from "../lib/app-error.js";
import { mergeProfessionalProfile } from "../lib/profile-helpers.js";
import { requireAuth } from "../middleware/auth-middleware.js";
import { authService } from "../services/auth-service.js";
import { fabricService } from "../services/fabric-service.js";
import { identityRegistryService } from "../services/identity-registry-service.js";
import { patientProfileStore } from "../services/patient-profile-store.js";
import { pinataService } from "../services/pinata-service.js";
import { professionalBootstrapService } from "../services/professional-bootstrap-service.js";

export const authRouter = express.Router();

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { identityId, secret, role } = req.body;

    assert(identityId, 400, "identityId is required");
    assert(secret, 400, "secret is required");
    assert(role, 400, "role is required");

    const registryEntry = await identityRegistryService.findUser(identityId, role);
    assert(registryEntry, 401, "Unknown Fabric identity");
    assert(registryEntry.secret === secret, 401, "Invalid credentials");

    await fabricService.ensureIdentity(identityId);

    let userProfile;

    if (role === "patient") {
      const patientProfile = await patientProfileStore.get(identityId);
      if (!patientProfile.fullName && registryEntry.fullName) {
        await patientProfileStore.set(identityId, {
          fullName: registryEntry.fullName,
        });
      }
      userProfile = {
        role: "patient",
        identityId,
        displayName: patientProfile.fullName || registryEntry.fullName || "Patient",
        profile: patientProfile.fullName
          ? patientProfile
          : await patientProfileStore.get(identityId),
      };
    } else {
      await professionalBootstrapService.ensureConfiguredProfessional(identityId);
      const professionalRecord = await fabricService.getProfessionalByIdentity(
        identityId,
        identityId,
      );
      assert(professionalRecord, 403, "This identity is not registered on the Fabric ledger");
      assert(
        professionalRecord.role === role,
        403,
        "The connected Fabric identity is registered with a different role",
      );
      assert(professionalRecord.status === "active", 403, "This professional account is not active");

      const offchainProfile = professionalRecord.profileCid
        ? await pinataService.readEncryptedJson(professionalRecord.profileCid)
        : {};

      userProfile = {
        role: professionalRecord.role,
        identityId,
        professionalId: professionalRecord.professionalId,
        displayName: professionalRecord.fullName,
        licenseNumber: professionalRecord.licenseNumber,
        status: professionalRecord.status,
        profile: mergeProfessionalProfile(professionalRecord, offchainProfile),
      };
    }

    const token = authService.issueToken(userProfile);

    res.json({
      token,
      user: userProfile,
    });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user.role === "patient") {
      const profile = await patientProfileStore.get(req.user.identityId);
      res.json({
        ...req.user,
        profile,
      });
      return;
    }

    const professionalRecord = await fabricService.getProfessionalByIdentity(
      req.user.identityId,
      req.user.identityId,
    );
    const offchainProfile = professionalRecord?.profileCid
      ? await pinataService.readEncryptedJson(professionalRecord.profileCid)
      : {};

    res.json({
      ...req.user,
      profile: professionalRecord
        ? mergeProfessionalProfile(professionalRecord, offchainProfile)
        : null,
    });
  }),
);
