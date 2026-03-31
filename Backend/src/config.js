import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, "..");
const projectRoot = path.resolve(backendRoot, "..");

function resolvePath(value, fallback) {
  if (!value) {
    return fallback;
  }

  return path.isAbsolute(value) ? value : path.resolve(projectRoot, value);
}

const config = {
  projectRoot,
  backendRoot,
  port: Number(process.env.PORT || 4000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET || "change-me-in-production",
  offchainEncryptionKey:
    process.env.OFFCHAIN_ENCRYPTION_KEY || "local-dev-encryption-key-change-me",
  localOffchainDir: resolvePath(
    process.env.LOCAL_OFFCHAIN_DIR,
    path.join(backendRoot, "storage", "offchain"),
  ),
  localProfileStorePath: resolvePath(
    process.env.LOCAL_PROFILE_STORE_PATH,
    path.join(backendRoot, "storage", "patient-profiles.json"),
  ),
  demoUsersPath: resolvePath(
    process.env.DEMO_USERS_PATH,
    path.join(backendRoot, "config", "demo-users.json"),
  ),
  demoProfessionalsPath: resolvePath(
    process.env.DEMO_PROFESSIONALS_PATH,
    path.join(backendRoot, "config", "demo-professionals.json"),
  ),
  pinata: {
    jwt: process.env.PINATA_JWT || "",
    gatewayBaseUrl: process.env.PINATA_GATEWAY_BASE_URL || "https://gateway.pinata.cloud/ipfs",
  },
  fabric: {
    connectionProfilePath: resolvePath(
      process.env.FABRIC_CONNECTION_PROFILE,
      path.join(
        projectRoot,
        "fabric-samples",
        "test-network",
        "organizations",
        "peerOrganizations",
        "org1.example.com",
        "connection-org1.json",
      ),
    ),
    walletPath: resolvePath(
      process.env.FABRIC_WALLET_PATH,
      path.join(backendRoot, "wallet"),
    ),
    adminIdentity: process.env.FABRIC_ADMIN_IDENTITY || "ca-admin",
    caAdminIdentity: process.env.FABRIC_CA_ADMIN_IDENTITY || "ca-admin",
    caAdminUserId: process.env.FABRIC_CA_ADMIN_USER_ID || "admin",
    caAdminPassword: process.env.FABRIC_CA_ADMIN_PASSWORD || "adminpw",
    channelName: process.env.FABRIC_CHANNEL || "prescriptionchannel",
    chaincodeName: process.env.FABRIC_CHAINCODE || "prescriptionledger",
    asLocalhost: process.env.FABRIC_DISCOVERY_AS_LOCALHOST !== "false",
  },
};

fs.mkdirSync(config.localOffchainDir, { recursive: true });
fs.mkdirSync(path.dirname(config.localProfileStorePath), { recursive: true });

export { config };
