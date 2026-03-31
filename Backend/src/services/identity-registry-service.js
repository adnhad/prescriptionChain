import fs from "node:fs/promises";

import { config } from "../config.js";

async function readUsers() {
  return JSON.parse(await fs.readFile(config.demoUsersPath, "utf8"));
}

export const identityRegistryService = {
  async listUsers() {
    return readUsers();
  },
  async findUser(identityId, role) {
    const users = await readUsers();
    return (
      users.find(
        (entry) =>
          entry.identityId === identityId && (!role || entry.role === role),
      ) || null
    );
  },
};
