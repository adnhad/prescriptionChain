import crypto from "node:crypto";

import QRCode from "qrcode";

import { AppError, assert } from "../lib/app-error.js";
import { stableStringify } from "../lib/canonical.js";
import { mergeProfessionalProfile } from "../lib/profile-helpers.js";
import { fabricService } from "./fabric-service.js";
import { pinataService } from "./pinata-service.js";

function buildQrPayload(prescriptionId) {
  return stableStringify({
    app: "PrescriptionChain",
    version: 1,
    prescriptionId,
  });
}

export const prescriptionService = {
  async prepareDoctorProfile(identityId) {
    const record = await fabricService.getProfessionalByIdentity(identityId, identityId);
    if (!record) {
      throw new AppError(404, "Doctor profile not found on the ledger");
    }

    const offchainProfile = record.profileCid
      ? await pinataService.readEncryptedJson(record.profileCid)
      : {};

    return mergeProfessionalProfile(record, offchainProfile);
  },

  async createPrescription({ actor, payload }) {
    assert(actor.role === "doctor", 403, "Only doctors can create prescriptions");

    const doctorProfile = await this.prepareDoctorProfile(actor.identityId);
    const issuedAt = payload.consultationDate || new Date().toISOString();
    const prescriptionId = payload.prescriptionId || crypto.randomUUID();
    const expiresAt = payload.expiresAt;

    const offchainPayload = {
      prescriptionId,
      issuedAt,
      expiresAt,
      doctor: {
        professionalId: doctorProfile.professionalId,
        identityId: doctorProfile.identityId,
        fullName: doctorProfile.fullName,
        licenseNumber: doctorProfile.licenseNumber,
        specialty: doctorProfile.specialty,
      },
      patient: payload.patient,
      medications: payload.medications,
      notes: payload.notes || "",
      validityDurationMonths: payload.validityDurationMonths,
    };

    const payloadHash = crypto
      .createHash("sha256")
      .update(stableStringify(offchainPayload))
      .digest("hex");

    const offchain = await pinataService.storeEncryptedJson({
      name: `prescription-${prescriptionId}`,
      payload: offchainPayload,
    });

    const qrPayload = buildQrPayload(prescriptionId);
    const qrHash = crypto.createHash("sha256").update(qrPayload).digest("hex");
    const ledgerRecord = await fabricService.createPrescription(
      {
        prescriptionId,
        doctorIdentity: actor.identityId,
        patientIdentity: payload.patient.identityId,
        prescriptionHash: payloadHash,
        prescriptionCid: offchain.cid,
        issuedAt,
        expiresAt,
        qrHash,
      },
      actor.identityId,
    );

    return {
      ...ledgerRecord,
      qrCodeDataUrl: await QRCode.toDataURL(qrPayload),
      payloadHash,
    };
  },

  async buildPrescriptionSummary(record) {
    const offchainPayload = await pinataService.readEncryptedJson(record.prescriptionCid);

    return {
      ...record,
      doctorName: offchainPayload.doctor?.fullName || "",
      patientName: offchainPayload.patient?.fullName || "",
      patientNationalId: offchainPayload.patient?.nationalId || "",
      patientIdentityId: offchainPayload.patient?.identityId || "",
      medicationCount: Array.isArray(offchainPayload.medications)
        ? offchainPayload.medications.length
        : 0,
    };
  },

  async getPrescriptionView(prescriptionId, actingIdentity) {
    const ledgerRecord = await fabricService.getPrescription(prescriptionId, actingIdentity);
    if (!ledgerRecord) {
      throw new AppError(404, "Prescription not found");
    }

    const offchainPayload = await pinataService.readEncryptedJson(ledgerRecord.prescriptionCid);

    return {
      ...ledgerRecord,
      details: offchainPayload,
      qrCodeDataUrl: await QRCode.toDataURL(buildQrPayload(prescriptionId)),
    };
  },
};
