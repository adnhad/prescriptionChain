export function mergeProfessionalProfile(record, offchainProfile = {}) {
  return {
    professionalId: record.professionalId,
    identityId: record.identityId,
    role: record.role,
    status: record.status,
    fullName: record.fullName,
    licenseNumber: record.licenseNumber,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    approvedAt: record.approvedAt || null,
    approvedByIdentity: record.approvedByIdentity || null,
    profileCid: record.profileCid || null,
    profileHash: record.profileHash || null,
    organization: offchainProfile.organization || "",
    email: offchainProfile.email || "",
    phone: offchainProfile.phone || "",
    address: offchainProfile.address || "",
    specialty: offchainProfile.specialty || "",
    note: offchainProfile.note || "",
  };
}
