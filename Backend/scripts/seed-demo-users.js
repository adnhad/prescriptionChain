import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

import { config } from "../src/config.js";
import { fabricService } from "../src/services/fabric-service.js";
import { patientProfileStore } from "../src/services/patient-profile-store.js";
import { pinataService } from "../src/services/pinata-service.js";
import { identityRegistryService } from "../src/services/identity-registry-service.js";

const professionalsPath = path.join(config.backendRoot, "config", "demo-professionals.json");

async function main() {
  const professionals = JSON.parse(await fs.readFile(professionalsPath, "utf8"));
  const demoUsers = await identityRegistryService.listUsers();
  const adminSeed = professionals.find((entry) => entry.role === "admin");

  if (!adminSeed) {
    throw new Error("demo-professionals.json must contain an admin entry");
  }

  const orderedProfessionals = [
    adminSeed,
    ...professionals.filter((entry) => entry.identityId !== adminSeed.identityId),
  ];

  for (const professional of orderedProfessionals) {
    const existing = await fabricService.getProfessionalByIdentity(
      professional.identityId,
      adminSeed.identityId,
    );

    if (existing) {
      console.log(`Skipped existing professional identity: ${professional.identityId}`);
      continue;
    }

    const storedProfile = await pinataService.storeEncryptedJson({
      name: `professional-${professional.fullName.replaceAll(" ", "-").toLowerCase()}`,
      payload: professional.profile,
    });

    try {
      await fabricService.registerProfessional(
        {
          professionalId: crypto.randomUUID(),
          role: professional.role,
          identityId: professional.identityId,
          fullName: professional.fullName,
          licenseNumber: professional.licenseNumber,
          profileCid: storedProfile.cid,
          profileHash: storedProfile.hash,
        },
        adminSeed.identityId,
      );
      console.log(`Seeded ${professional.role}: ${professional.fullName}`);
    } catch (error) {
      if (!String(error.message || error).includes("already exists")) {
        throw error;
      }
      console.log(`Skipped existing professional: ${professional.fullName}`);
    }
  }

  const patients = demoUsers.filter((entry) => entry.role === "patient");
  for (const patient of patients) {
    await patientProfileStore.set(patient.identityId, {
      fullName: patient.fullName,
      email: `${patient.identityId}@prescriptionchain.local`,
      phone: "",
      address: "",
    });
    console.log(`Seeded patient profile: ${patient.identityId}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
