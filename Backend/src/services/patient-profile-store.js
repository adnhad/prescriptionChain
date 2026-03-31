import fs from "node:fs/promises";

import { config } from "../config.js";

async function readStore() {
  try {
    return JSON.parse(await fs.readFile(config.localProfileStorePath, "utf8"));
  } catch {
    return {};
  }
}

export const patientProfileStore = {
  async get(identityId) {
    const store = await readStore();
    return (
      store[identityId] || {
        fullName: "",
        email: "",
        phone: "",
        address: "",
      }
    );
  },
  async set(identityId, profile) {
    const store = await readStore();
    store[identityId] = {
      ...(store[identityId] || {}),
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    await fs.writeFile(config.localProfileStorePath, JSON.stringify(store, null, 2), "utf8");
    return store[identityId];
  },
};
