import fs from "node:fs/promises";

import { Gateway, Wallets } from "fabric-network";

import { config } from "../config.js";
import { AppError } from "../lib/app-error.js";

function parseLedgerPayload(payload) {
  const text = payload?.toString?.("utf8") ?? "";

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

class FabricService {
  async ensureIdentity(identity) {
    const wallet = await Wallets.newFileSystemWallet(config.fabric.walletPath);
    const exists = await wallet.get(identity);

    if (!exists) {
      throw new AppError(
        500,
        `Fabric identity "${identity}" was not found in ${config.fabric.walletPath}`,
      );
    }

    return wallet;
  }

  async getContract(identity = config.fabric.adminIdentity) {
    const wallet = await this.ensureIdentity(identity);
    const ccp = JSON.parse(
      await fs.readFile(config.fabric.connectionProfilePath, "utf8"),
    );
    const gateway = new Gateway();

    await gateway.connect(ccp, {
      wallet,
      identity,
      discovery: {
        enabled: true,
        asLocalhost: config.fabric.asLocalhost,
      },
    });

    const network = await gateway.getNetwork(config.fabric.channelName);
    const contract = network.getContract(config.fabric.chaincodeName);

    return {
      gateway,
      contract,
    };
  }

  async evaluateTransaction(name, args = [], identity = config.fabric.adminIdentity) {
    const { gateway, contract } = await this.getContract(identity);

    try {
      const result = await contract.evaluateTransaction(name, ...args);
      return parseLedgerPayload(result);
    } finally {
      gateway.disconnect();
    }
  }

  async submitTransaction(name, args = [], identity) {
    const { gateway, contract } = await this.getContract(identity);

    try {
      const result = await contract.submitTransaction(name, ...args);
      return parseLedgerPayload(result);
    } finally {
      gateway.disconnect();
    }
  }

  async getProfessionalByIdentity(identityId, actingIdentity = config.fabric.adminIdentity) {
    return this.evaluateTransaction("GetProfessionalByIdentity", [identityId], actingIdentity);
  }

  async listProfessionals(actingIdentity = config.fabric.adminIdentity) {
    return this.evaluateTransaction("ListProfessionals", [], actingIdentity);
  }

  async registerProfessional(professional, actingIdentity) {
    return this.submitTransaction(
      "RegisterProfessional",
      [JSON.stringify(professional)],
      actingIdentity,
    );
  }

  async bootstrapAdmin(professional, actingIdentity) {
    return this.submitTransaction(
      "BootstrapAdmin",
      [JSON.stringify(professional)],
      actingIdentity,
    );
  }

  async updateProfessionalStatus(professionalId, status, details, actingIdentity) {
    return this.submitTransaction(
      "UpdateProfessionalStatus",
      [professionalId, status, details || ""],
      actingIdentity,
    );
  }

  async updateProfessionalProfile(professionalId, profileCid, profileHash, actingIdentity) {
    return this.submitTransaction(
      "UpdateProfessionalProfile",
      [professionalId, profileCid, profileHash],
      actingIdentity,
    );
  }

  async createPrescription(payload, actingIdentity) {
    return this.submitTransaction(
      "CreatePrescription",
      [JSON.stringify(payload)],
      actingIdentity,
    );
  }

  async getPrescription(prescriptionId, actingIdentity = config.fabric.adminIdentity) {
    return this.evaluateTransaction("GetPrescription", [prescriptionId], actingIdentity);
  }

  async getDoctorPrescriptions(identityId, actingIdentity) {
    return this.evaluateTransaction("GetDoctorPrescriptions", [identityId], actingIdentity);
  }

  async getPatientPrescriptions(identityId, actingIdentity) {
    return this.evaluateTransaction("GetPatientPrescriptions", [identityId], actingIdentity);
  }

  async getPharmacistPrescriptions(identityId, actingIdentity) {
    return this.evaluateTransaction("GetPharmacistPrescriptions", [identityId], actingIdentity);
  }

  async markPrescriptionUsed(prescriptionId, actingIdentity) {
    return this.submitTransaction(
      "MarkPrescriptionAsUsed",
      [prescriptionId, new Date().toISOString()],
      actingIdentity,
    );
  }

  async getAuditLogs(actingIdentity = config.fabric.adminIdentity) {
    return this.evaluateTransaction("GetAuditLogs", [], actingIdentity);
  }
}

export const fabricService = new FabricService();
