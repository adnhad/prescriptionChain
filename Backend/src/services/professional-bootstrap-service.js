import crypto from "node:crypto";
import fs from "node:fs/promises";

import { config } from "../config.js";
import { pinataService } from "./pinata-service.js";
import { fabricService } from "./fabric-service.js";

async function readDemoProfessionals() {
  return JSON.parse(await fs.readFile(config.demoProfessionalsPath, "utf8"));
}

async function createProfessionalRecord(professional, actingIdentity) {
  const storedProfile = await pinataService.storeEncryptedJson({
    name: `professional-${professional.identityId}`,
    payload: {
      ...(professional.profile || {}),
      fullName: professional.fullName,
      licenseNumber: professional.licenseNumber,
    },
  });

  return fabricService.registerProfessional(
    {
      professionalId: crypto.randomUUID(),
      role: professional.role,
      identityId: professional.identityId,
      fullName: professional.fullName,
      licenseNumber: professional.licenseNumber,
      profileCid: storedProfile.cid,
      profileHash: storedProfile.hash,
    },
    actingIdentity,
  );
}

async function bootstrapAdmin(admin) {
  const storedProfile = await pinataService.storeEncryptedJson({
    name: `professional-${admin.identityId}`,
    payload: {
      ...(admin.profile || {}),
      fullName: admin.fullName,
      licenseNumber: admin.licenseNumber,
    },
  });

  return fabricService.bootstrapAdmin(
    {
      professionalId: crypto.randomUUID(),
      fullName: admin.fullName,
      licenseNumber: admin.licenseNumber,
      profileCid: storedProfile.cid,
      profileHash: storedProfile.hash,
    },
    admin.identityId,
  );
}

export const professionalBootstrapService = {
  async ensureConfiguredProfessional(identityId) {
    const professionals = await readDemoProfessionals();
    const target = professionals.find((entry) => entry.identityId === identityId);

    if (!target) {
      return null;
    }

    const existing = await fabricService.getProfessionalByIdentity(
      identityId,
      identityId,
    ).catch(() => null);

    const admin = professionals.find((entry) => entry.role === "admin");

    if (!admin) {
      return existing;
    }

    let adminRecord = await fabricService.getProfessionalByIdentity(
      admin.identityId,
      admin.identityId,
    ).catch(() => null);

    if (!adminRecord || adminRecord.status !== "active") {
      await bootstrapAdmin(admin);
      adminRecord = await fabricService.getProfessionalByIdentity(
        admin.identityId,
        admin.identityId,
      ).catch(() => null);
    }

    if (target.identityId === admin.identityId) {
      return fabricService.getProfessionalByIdentity(identityId, identityId);
    }

    if (existing) {
      if (existing.status === "pending" && adminRecord?.status === "active") {
        await fabricService.updateProfessionalStatus(
          existing.professionalId,
          "active",
          "Activated automatically during demo bootstrap",
          admin.identityId,
        );
        return fabricService.getProfessionalByIdentity(identityId, identityId);
      }

      return existing;
    }

    try {
      const created = await createProfessionalRecord(target, admin.identityId);

      if (created?.status !== "active" && adminRecord?.status === "active") {
        await fabricService.updateProfessionalStatus(
          created.professionalId,
          "active",
          "Activated automatically during demo bootstrap",
          admin.identityId,
        );
      }
    } catch (error) {
      if (!String(error?.message || error).includes("already registered")) {
        throw error;
      }
    }

    return fabricService.getProfessionalByIdentity(identityId, identityId);
  },
};
