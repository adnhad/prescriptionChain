import fs from "node:fs/promises";

import FabricCAServices from "fabric-ca-client";
import { Wallets } from "fabric-network";

import { config } from "../src/config.js";
import { identityRegistryService } from "../src/services/identity-registry-service.js";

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

async function main() {
  const wallet = await Wallets.newFileSystemWallet(config.fabric.walletPath);
  const caClient = await buildCaClient();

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
  const provider = wallet
    .getProviderRegistry()
    .getProvider(adminIdentity.type);
  const adminUser = await provider.getUserContext(adminIdentity, config.fabric.caAdminIdentity);

  const users = await identityRegistryService.listUsers();

  for (const user of users) {
    if (await wallet.get(user.identityId)) {
      console.log(`Fabric identity already present: ${user.identityId}`);
      continue;
    }

    try {
      await caClient.register(
        {
          affiliation: "org1.department1",
          enrollmentID: user.identityId,
          enrollmentSecret: user.secret,
          role: "client",
        },
        adminUser,
      );
    } catch (error) {
      if (!String(error.message || error).includes("is already registered")) {
        throw error;
      }
    }

    const enrollment = await caClient.enroll({
      enrollmentID: user.identityId,
      enrollmentSecret: user.secret,
    });

    await wallet.put(user.identityId, {
      credentials: {
        certificate: enrollment.certificate,
        privateKey: enrollment.key.toBytes(),
      },
      mspId: "Org1MSP",
      type: "X.509",
    });

    console.log(`Enrolled Fabric identity: ${user.identityId}`);
  }

  if (await wallet.get("admin-local")) {
    await wallet.remove("admin-local");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
