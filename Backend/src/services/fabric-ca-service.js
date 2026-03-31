import fs from "node:fs/promises";

import FabricCAServices from "fabric-ca-client";
import { Wallets } from "fabric-network";

import { config } from "../config.js";
import { AppError } from "../lib/app-error.js";

async function buildCaClient() {
  const ccp = JSON.parse(await fs.readFile(config.fabric.connectionProfilePath, "utf8"));
  const caName = Object.keys(ccp.certificateAuthorities)[0];
  const caInfo = ccp.certificateAuthorities[caName];

  return new FabricCAServices(
    caInfo.url,
    { trustedRoots: caInfo.tlsCACerts.pem, verify: false },
    caInfo.caName,
  );
}

async function ensureCaAdminContext(wallet, caClient) {
  if (!(await wallet.get(config.fabric.caAdminIdentity))) {
    const enrollment = await caClient.enroll({
      enrollmentID: config.fabric.caAdminUserId,
      enrollmentSecret: config.fabric.caAdminPassword,
    });

    await wallet.put(config.fabric.caAdminIdentity, {
      credentials: {
        certificate: enrollment.certificate,
        privateKey: enrollment.key.toBytes(),
      },
      mspId: "Org1MSP",
      type: "X.509",
    });
  }

  const adminIdentity = await wallet.get(config.fabric.caAdminIdentity);
  const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
  return provider.getUserContext(adminIdentity, config.fabric.caAdminIdentity);
}

export const fabricCaService = {
  async registerAndEnrollIdentity({ identityId, secret }) {
    const wallet = await Wallets.newFileSystemWallet(config.fabric.walletPath);

    if (await wallet.get(identityId)) {
      throw new AppError(409, `Fabric identity ${identityId} already exists in the wallet`);
    }

    const caClient = await buildCaClient();
    const adminUser = await ensureCaAdminContext(wallet, caClient);

    try {
      await caClient.register(
        {
          affiliation: "org1.department1",
          enrollmentID: identityId,
          enrollmentSecret: secret,
          role: "client",
        },
        adminUser,
      );
    } catch (error) {
      if (!String(error?.message || error).includes("is already registered")) {
        throw error;
      }
    }

    const enrollment = await caClient.enroll({
      enrollmentID: identityId,
      enrollmentSecret: secret,
    });

    await wallet.put(identityId, {
      credentials: {
        certificate: enrollment.certificate,
        privateKey: enrollment.key.toBytes(),
      },
      mspId: "Org1MSP",
      type: "X.509",
    });
  },
};
