import fs from "node:fs/promises";

import { config } from "../config.js";
import { AppError } from "../lib/app-error.js";

async function readUsers() {
  try {
    return JSON.parse(await fs.readFile(config.demoUsersPath, "utf8"));
  } catch {
    return [];
  }
}

async function writeUsers(users) {
  await fs.writeFile(config.demoUsersPath, JSON.stringify(users, null, 2), "utf8");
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
  async addUser(user) {
    const users = await readUsers();
    const existing = users.find((entry) => entry.identityId === user.identityId);

    if (existing) {
      throw new AppError(409, `Identity ${user.identityId} already exists in the registry`);
    }

    users.push(user);
    await writeUsers(users);
    return user;
  },
};
