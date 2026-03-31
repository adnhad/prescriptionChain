'use strict';

const { Contract } = require('fabric-contract-api');

function sortObject(value) {
  if (Array.isArray(value)) {
    return value.map(sortObject);
  }

  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((accumulator, key) => {
        accumulator[key] = sortObject(value[key]);
        return accumulator;
      }, {});
  }

  return value;
}

function asJson(value) {
  return JSON.stringify(sortObject(value));
}

function professionalKey(professionalId) {
  return `professional:${professionalId}`;
}

function prescriptionKey(prescriptionId) {
  return `prescription:${prescriptionId}`;
}

function auditKey(auditId) {
  return `audit:${auditId}`;
}

function normalizeIdentityId(identityId) {
  return String(identityId || '')
    .trim()
    .replace(/::+$/, '');
}

class PrescriptionLedgerContract extends Contract {
  getInvokerIdentityId(ctx) {
    const certificate = ctx.clientIdentity.getX509Certificate?.();

    if (certificate?.subject?.commonName) {
      return certificate.subject.commonName;
    }

    const serializedId = ctx.clientIdentity.getID?.() || '';
    const match = serializedId.match(/CN=([^,\/]+)/i);

    if (match?.[1]) {
      return normalizeIdentityId(match[1]);
    }

    throw new Error('Unable to resolve the invoking Fabric identity');
  }

  async professionalExists(ctx, professionalId) {
    const bytes = await ctx.stub.getState(professionalKey(professionalId));
    return !!bytes && bytes.length > 0;
  }

  async getProfessionalRecord(ctx, professionalId) {
    const bytes = await ctx.stub.getState(professionalKey(professionalId));

    if (!bytes || !bytes.length) {
      throw new Error(`Professional ${professionalId} does not exist`);
    }

    return JSON.parse(bytes.toString());
  }

  async getProfessionalByIdentityRecord(ctx, identityId) {
    const normalizedIdentityId = normalizeIdentityId(identityId);
    const iterator = await ctx.stub.getStateByPartialCompositeKey('identity~professional', [
      normalizedIdentityId,
    ]);
    const matches = [];

    while (true) {
      const result = await iterator.next();

      if (result.done) {
        await iterator.close();
        break;
      }

      const { attributes } = ctx.stub.splitCompositeKey(result.value.key);
      matches.push(await this.getProfessionalRecord(ctx, attributes[1]));
    }

    if (matches.length === 0) {
      return null;
    }

    matches.sort((left, right) => {
      const statusRank = (entry) =>
        entry.status === 'active' ? 2 : entry.status === 'pending' ? 1 : 0;
      const statusDelta = statusRank(right) - statusRank(left);

      if (statusDelta !== 0) {
        return statusDelta;
      }

      return (right.updatedAt || right.createdAt || '').localeCompare(
        left.updatedAt || left.createdAt || '',
      );
    });

    return matches[0];
  }

  async appendAudit(ctx, audit) {
    await ctx.stub.putState(auditKey(audit.auditId), Buffer.from(asJson(audit)));
  }

  async RegisterProfessional(ctx, payloadJson) {
    const payload = JSON.parse(payloadJson);
    const actorIdentity = this.getInvokerIdentityId(ctx);
    const existing = await this.ListProfessionals(ctx);
    const hasAdmin = existing.some((entry) => entry.role === 'admin');
    const targetIdentityId = normalizeIdentityId(payload.identityId);
    const existingIdentity = await this.getProfessionalByIdentityRecord(ctx, targetIdentityId);

    if (hasAdmin) {
      const actor = await this.GetProfessionalByIdentity(ctx, actorIdentity);
      if (!actor || actor.role !== 'admin' || actor.status !== 'active') {
        throw new Error('Only an active admin can register professionals');
      }
    }

    if (await this.professionalExists(ctx, payload.professionalId)) {
      throw new Error(`Professional ${payload.professionalId} already exists`);
    }

    if (existingIdentity) {
      throw new Error(`Identity ${payload.identityId} is already registered`);
    }

    const timestamp = new Date(ctx.stub.getTxTimestamp().seconds.low * 1000).toISOString();
    const professional = {
      docType: 'professional',
      professionalId: payload.professionalId,
      role: payload.role,
      identityId: targetIdentityId,
      fullName: payload.fullName,
      licenseNumber: payload.licenseNumber,
      profileCid: payload.profileCid,
      profileHash: payload.profileHash,
      status: hasAdmin ? 'pending' : 'active',
      createdAt: timestamp,
      updatedAt: timestamp,
      approvedAt: hasAdmin ? null : timestamp,
      approvedByIdentity: hasAdmin ? null : actorIdentity,
    };

    await ctx.stub.putState(
      professionalKey(payload.professionalId),
      Buffer.from(asJson(professional)),
    );
    await ctx.stub.putState(
      ctx.stub.createCompositeKey('identity~professional', [
        professional.identityId,
        professional.professionalId,
      ]),
      Buffer.from('\u0000'),
    );

    await this.appendAudit(ctx, {
      docType: 'audit',
      auditId: ctx.stub.getTxID(),
      action: 'registered',
      actorIdentity,
      actorRole: hasAdmin ? 'admin' : professional.role,
      targetId: professional.professionalId,
      details: `${professional.role} registration submitted`,
      timestamp,
      txId: ctx.stub.getTxID(),
    });

    return professional;
  }

  async BootstrapAdmin(ctx, payloadJson) {
    const payload = JSON.parse(payloadJson);
    const actorIdentity = this.getInvokerIdentityId(ctx);
    const timestamp = new Date(ctx.stub.getTxTimestamp().seconds.low * 1000).toISOString();
    const existing = await this.getProfessionalByIdentityRecord(ctx, actorIdentity);

    if (existing) {
      if (existing.role !== 'admin') {
        throw new Error('The invoking identity is already registered with a non-admin role');
      }

      existing.status = 'active';
      existing.fullName = payload.fullName || existing.fullName;
      existing.licenseNumber = payload.licenseNumber || existing.licenseNumber;
      existing.profileCid = payload.profileCid || existing.profileCid;
      existing.profileHash = payload.profileHash || existing.profileHash;
      existing.updatedAt = timestamp;
      existing.approvedAt = timestamp;
      existing.approvedByIdentity = actorIdentity;

      await ctx.stub.putState(
        professionalKey(existing.professionalId),
        Buffer.from(asJson(existing)),
      );
      await this.appendAudit(ctx, {
        docType: 'audit',
        auditId: ctx.stub.getTxID(),
        action: 'admin-bootstrapped',
        actorIdentity,
        actorRole: 'admin',
        targetId: existing.professionalId,
        details: 'Admin identity bootstrapped from the invoking Fabric certificate',
        timestamp,
        txId: ctx.stub.getTxID(),
      });

      return existing;
    }

    const professional = {
      docType: 'professional',
      professionalId: payload.professionalId,
      role: 'admin',
      identityId: actorIdentity,
      fullName: payload.fullName,
      licenseNumber: payload.licenseNumber,
      profileCid: payload.profileCid,
      profileHash: payload.profileHash,
      status: 'active',
      createdAt: timestamp,
      updatedAt: timestamp,
      approvedAt: timestamp,
      approvedByIdentity: actorIdentity,
    };

    await ctx.stub.putState(
      professionalKey(professional.professionalId),
      Buffer.from(asJson(professional)),
    );
    await ctx.stub.putState(
      ctx.stub.createCompositeKey('identity~professional', [
        professional.identityId,
        professional.professionalId,
      ]),
      Buffer.from('\u0000'),
    );
    await this.appendAudit(ctx, {
      docType: 'audit',
      auditId: ctx.stub.getTxID(),
      action: 'admin-bootstrapped',
      actorIdentity,
      actorRole: 'admin',
      targetId: professional.professionalId,
      details: 'Admin identity bootstrapped from the invoking Fabric certificate',
      timestamp,
      txId: ctx.stub.getTxID(),
    });

    return professional;
  }

  async UpdateProfessionalStatus(ctx, professionalId, status, details) {
    const professional = await this.getProfessionalRecord(ctx, professionalId);
    const actorIdentity = this.getInvokerIdentityId(ctx);
    const actor = await this.GetProfessionalByIdentity(ctx, actorIdentity);

    if (!actor || actor.role !== 'admin' || actor.status !== 'active') {
      throw new Error('Only an active admin can change professional statuses');
    }

    const timestamp = new Date(ctx.stub.getTxTimestamp().seconds.low * 1000).toISOString();

    professional.status = status;
    professional.updatedAt = timestamp;

    if (status === 'active') {
      professional.approvedAt = timestamp;
      professional.approvedByIdentity = actor.identityId;
    }

    await ctx.stub.putState(professionalKey(professionalId), Buffer.from(asJson(professional)));
    await this.appendAudit(ctx, {
      docType: 'audit',
      auditId: ctx.stub.getTxID(),
      action: status,
      actorIdentity: actor.identityId,
      actorRole: actor.role,
      targetId: professional.professionalId,
      details: details || `${professional.fullName} changed to ${status}`,
      timestamp,
      txId: ctx.stub.getTxID(),
    });

    return professional;
  }

  async UpdateProfessionalProfile(ctx, professionalId, profileCid, profileHash) {
    const professional = await this.getProfessionalRecord(ctx, professionalId);
    const actorIdentity = this.getInvokerIdentityId(ctx);
    const actor = await this.GetProfessionalByIdentity(ctx, actorIdentity);

    if (
      professional.identityId !== actorIdentity &&
      (!actor || actor.role !== 'admin' || actor.status !== 'active')
    ) {
      throw new Error('Only the professional owner or an admin can update the profile');
    }

    professional.profileCid = profileCid;
    professional.profileHash = profileHash;
    professional.updatedAt = new Date(ctx.stub.getTxTimestamp().seconds.low * 1000).toISOString();

    await ctx.stub.putState(professionalKey(professionalId), Buffer.from(asJson(professional)));
    return professional;
  }

  async GetProfessionalByIdentity(ctx, identityId) {
    return this.getProfessionalByIdentityRecord(ctx, normalizeIdentityId(identityId));
  }

  async ListProfessionals(ctx) {
    const iterator = await ctx.stub.getStateByRange('professional:', 'professional;');
    const results = [];

    while (true) {
      const result = await iterator.next();

      if (result.done) {
        await iterator.close();
        break;
      }

      if (result.value?.value) {
        results.push(JSON.parse(result.value.value.toString()));
      }
    }

    return results.sort((left, right) => left.fullName.localeCompare(right.fullName));
  }

  async CreatePrescription(ctx, payloadJson) {
    const payload = JSON.parse(payloadJson);
    const actorIdentity = this.getInvokerIdentityId(ctx);
    const doctorIdentity = normalizeIdentityId(payload.doctorIdentity);
    const patientIdentity = normalizeIdentityId(payload.patientIdentity);
    const doctor = await this.GetProfessionalByIdentity(ctx, doctorIdentity);

    if (!doctor || doctor.role !== 'doctor' || doctor.status !== 'active') {
      throw new Error('Prescription creator must be an active doctor');
    }

    if (doctor.identityId !== actorIdentity) {
      throw new Error('The invoking Fabric identity does not match the doctor identity');
    }

    const existing = await ctx.stub.getState(prescriptionKey(payload.prescriptionId));
    if (existing && existing.length) {
      throw new Error(`Prescription ${payload.prescriptionId} already exists`);
    }

    const timestamp = new Date(ctx.stub.getTxTimestamp().seconds.low * 1000).toISOString();
    const prescription = {
      docType: 'prescription',
      prescriptionId: payload.prescriptionId,
      doctorIdentity,
      patientIdentity,
      pharmacistIdentity: '',
      prescriptionHash: payload.prescriptionHash,
      prescriptionCid: payload.prescriptionCid,
      qrHash: payload.qrHash,
      status: 'active',
      issuedAt: payload.issuedAt,
      expiresAt: payload.expiresAt,
      createdAt: timestamp,
      updatedAt: timestamp,
      usedAt: '',
    };

    await ctx.stub.putState(
      prescriptionKey(payload.prescriptionId),
      Buffer.from(asJson(prescription)),
    );
    await ctx.stub.putState(
      ctx.stub.createCompositeKey('doctor~prescription', [
        prescription.doctorIdentity,
        prescription.prescriptionId,
      ]),
      Buffer.from('\u0000'),
    );
    await ctx.stub.putState(
      ctx.stub.createCompositeKey('patient~prescription', [
        prescription.patientIdentity,
        prescription.prescriptionId,
      ]),
      Buffer.from('\u0000'),
    );

    await this.appendAudit(ctx, {
      docType: 'audit',
      auditId: ctx.stub.getTxID(),
      action: 'prescription-created',
      actorIdentity: prescription.doctorIdentity,
      actorRole: 'doctor',
      targetId: prescription.prescriptionId,
      details: `Prescription created for patient ${prescription.patientIdentity}`,
      timestamp,
      txId: ctx.stub.getTxID(),
    });

    return prescription;
  }

  async GetPrescription(ctx, prescriptionId) {
    const bytes = await ctx.stub.getState(prescriptionKey(prescriptionId));

    if (!bytes || !bytes.length) {
      return null;
    }

    return JSON.parse(bytes.toString());
  }

  async collectCompositeRecords(ctx, prefix, identityId) {
    const iterator = await ctx.stub.getStateByPartialCompositeKey(prefix, [identityId]);
    const results = [];

    while (true) {
      const result = await iterator.next();

      if (result.done) {
        await iterator.close();
        break;
      }

      const { attributes } = ctx.stub.splitCompositeKey(result.value.key);
      const record = await this.GetPrescription(ctx, attributes[1]);

      if (record) {
        results.push(record);
      }
    }

    return results.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  async GetDoctorPrescriptions(ctx, identityId) {
    return this.collectCompositeRecords(ctx, 'doctor~prescription', normalizeIdentityId(identityId));
  }

  async GetPatientPrescriptions(ctx, identityId) {
    return this.collectCompositeRecords(ctx, 'patient~prescription', normalizeIdentityId(identityId));
  }

  async GetPharmacistPrescriptions(ctx, identityId) {
    return this.collectCompositeRecords(ctx, 'pharmacist~prescription', normalizeIdentityId(identityId));
  }

  async MarkPrescriptionAsUsed(ctx, prescriptionId, usedAt) {
    const pharmacistIdentity = this.getInvokerIdentityId(ctx);
    const pharmacist = await this.GetProfessionalByIdentity(ctx, pharmacistIdentity);

    if (!pharmacist || pharmacist.role !== 'pharmacist' || pharmacist.status !== 'active') {
      throw new Error('Only an active pharmacist can mark a prescription as used');
    }

    const prescription = await this.GetPrescription(ctx, prescriptionId);

    if (!prescription) {
      throw new Error(`Prescription ${prescriptionId} does not exist`);
    }

    if (prescription.status !== 'active') {
      throw new Error(`Prescription ${prescriptionId} is already ${prescription.status}`);
    }

    if (new Date(prescription.expiresAt).getTime() < Date.now()) {
      throw new Error(`Prescription ${prescriptionId} has expired`);
    }

    prescription.status = 'used';
    prescription.pharmacistIdentity = pharmacist.identityId;
    prescription.usedAt = usedAt;
    prescription.updatedAt = usedAt;

    await ctx.stub.putState(prescriptionKey(prescriptionId), Buffer.from(asJson(prescription)));
    await ctx.stub.putState(
      ctx.stub.createCompositeKey('pharmacist~prescription', [
        prescription.pharmacistIdentity,
        prescription.prescriptionId,
      ]),
      Buffer.from('\u0000'),
    );

    await this.appendAudit(ctx, {
      docType: 'audit',
      auditId: ctx.stub.getTxID(),
      action: 'prescription-used',
      actorIdentity: pharmacist.identityId,
      actorRole: 'pharmacist',
      targetId: prescription.prescriptionId,
      details: `Prescription dispensed by ${pharmacist.identityId}`,
      timestamp: usedAt,
      txId: ctx.stub.getTxID(),
    });

    return prescription;
  }

  async GetAuditLogs(ctx) {
    const iterator = await ctx.stub.getStateByRange('audit:', 'audit;');
    const results = [];

    while (true) {
      const result = await iterator.next();

      if (result.done) {
        await iterator.close();
        break;
      }

      if (result.value?.value) {
        results.push(JSON.parse(result.value.value.toString()));
      }
    }

    return results.sort((left, right) => right.timestamp.localeCompare(left.timestamp));
  }
}

module.exports = { PrescriptionLedgerContract };
