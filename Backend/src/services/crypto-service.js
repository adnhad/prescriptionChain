import crypto from "node:crypto";

import { stableStringify } from "../lib/canonical.js";

function deriveKey(secret) {
  return crypto.createHash("sha256").update(secret).digest();
}

function hashString(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export const cryptoService = {
  hashString,
  hashJson(value) {
    return hashString(stableStringify(value));
  },
  encryptJson(value, secret) {
    const iv = crypto.randomBytes(12);
    const key = deriveKey(secret);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const plaintext = stableStringify(value);
    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      algorithm: "aes-256-gcm",
      iv: iv.toString("hex"),
      authTag: authTag.toString("hex"),
      ciphertext: encrypted.toString("base64"),
      plaintextHash: hashString(plaintext),
    };
  },
  decryptEnvelope(envelope, secret) {
    const key = deriveKey(secret);
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(envelope.iv, "hex"),
    );
    decipher.setAuthTag(Buffer.from(envelope.authTag, "hex"));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, "base64")),
      decipher.final(),
    ]).toString("utf8");

    return JSON.parse(decrypted);
  },
};
