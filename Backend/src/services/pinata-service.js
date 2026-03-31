import fs from "node:fs/promises";
import path from "node:path";

import { config } from "../config.js";
import { AppError } from "../lib/app-error.js";
import { cryptoService } from "./crypto-service.js";

async function uploadToPinata(name, value) {
  const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.pinata.jwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      pinataMetadata: {
        name,
      },
      pinataContent: value,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new AppError(502, "Pinata upload failed", text);
  }

  const payload = await response.json();
  return payload.IpfsHash;
}

async function fetchFromPinata(cid) {
  const response = await fetch(`${config.pinata.gatewayBaseUrl}/${cid}`);

  if (!response.ok) {
    const text = await response.text();
    throw new AppError(502, "Unable to fetch encrypted payload from Pinata", text);
  }

  return response.json();
}

export const pinataService = {
  async storeEncryptedJson({ name, payload }) {
    const envelope = {
      kind: "prescriptionchain-encrypted-payload",
      version: 1,
      createdAt: new Date().toISOString(),
      ...cryptoService.encryptJson(payload, config.offchainEncryptionKey),
    };

    if (config.pinata.jwt) {
      const cid = await uploadToPinata(name, envelope);
      return {
        cid,
        hash: envelope.plaintextHash,
        storage: "pinata",
      };
    }

    const hash = envelope.plaintextHash;
    const localPath = path.join(config.localOffchainDir, `${hash}.json`);
    await fs.writeFile(localPath, JSON.stringify(envelope, null, 2), "utf8");

    return {
      cid: `local-${hash}`,
      hash,
      storage: "local",
    };
  },
  async readEncryptedJson(cid) {
    const envelope = cid.startsWith("local-")
      ? JSON.parse(
          await fs.readFile(
            path.join(config.localOffchainDir, `${cid.replace("local-", "")}.json`),
            "utf8",
          ),
        )
      : await fetchFromPinata(cid);

    return cryptoService.decryptEnvelope(envelope, config.offchainEncryptionKey);
  },
};
