# PrescriptionChain

PrescriptionChain is a Fabric-first prescription DApp built around a realistic local stack:

- `Frontend/`: React + Vite application for admin, doctor, pharmacist, and patient workflows.
- `Backend/`: Express API for Fabric-native login, JWT sessions, encrypted off-chain storage, and Fabric gateway access.
- `Fabric/chaincode/prescription-ledger/`: Hyperledger Fabric chaincode for professional registration, prescription lifecycle, and audit events.

## Architecture

1. Users are enrolled through the local Fabric CA and receive X.509 identities.
2. The frontend logs in with a Fabric `identityId` and enrollment secret.
3. The backend verifies the identity exists in the local Fabric wallet, then issues a JWT for the web session.
4. Sensitive medical data is encrypted off-chain and stored either in Pinata IPFS or the local encrypted fallback.
5. Hyperledger Fabric stores only prescription hashes, off-chain CIDs, lifecycle state, professional identities, and audit records.
6. Chaincode authorization is based on the real invoking Fabric certificate for write operations.

## Current Functional Scope

- Admins can review professionals and approve or reject them.
- Doctors can create prescriptions with encrypted off-chain payloads and on-chain hashes.
- Pharmacists can verify a prescription and mark it as dispensed on Fabric.
- Patients can log in and view their prescriptions.
- QR codes encode the prescription id used by the pharmacist verification screen.

## Local Setup

### 1. Prepare environment files

- Copy `Backend/.env.example` to `Backend/.env`.
- Set `JWT_SECRET`.
- Set `OFFCHAIN_ENCRYPTION_KEY`.
- Optionally set `PINATA_JWT` to use real Pinata uploads.

If `PINATA_JWT` is left empty, encrypted payloads are stored locally in `Backend/storage/offchain/`.

### 2. Review demo identities

The default local demo identities live in:

- [demo-users.json](C:/Users/ORIGINAL/IdeaProjects/PrescriptionChain/Backend/config/demo-users.json)
- [demo-professionals.json](C:/Users/ORIGINAL/IdeaProjects/PrescriptionChain/Backend/config/demo-professionals.json)

Default credentials:

- `admin.local / adminpw-local`
- `doctor.karim / doctorpw-local`
- `pharmacist.samira / pharmacistpw-local`
- `patient.hassan / patientpw-local`

### 3. Boot the local Fabric network

Run from the project root:

```powershell
.\Fabric\scripts\bootstrap-local-network.ps1
```

This script:

- clones `fabric-samples` if needed
- downloads Fabric binaries and Docker images
- starts the official Fabric test network
- creates channel `prescriptionchannel`
- deploys the `prescriptionledger` chaincode from this repository

### 4. Install backend dependencies

```powershell
cd Backend
npm install
```

### 5. Enroll Fabric identities into the backend wallet

```powershell
cd Backend
npm run fabric:enroll
```

This will:

- enroll the Fabric CA admin as `ca-admin`
- register and enroll each identity from `demo-users.json`
- store those identities in `Backend/wallet`

### 6. Seed the professional registry

```powershell
cd Backend
npm run seed:demo
```

This will:

- seed the admin, doctor, and pharmacist as professionals on Fabric
- seed patient profile data into the local off-chain profile store

### 7. Start the backend

```powershell
cd Backend
npm run dev
```

Backend base URL:

- `http://localhost:4000`

### 8. Start the frontend

```powershell
cd Frontend
npm install
npm run dev
```

Frontend base URL:

- `http://localhost:5173`

## Login Model

This project no longer uses MetaMask.

Use Fabric-native credentials on the login screens:

- doctor and pharmacist log in from the main landing page
- patients log in from `/patient/login`
- admins log in from `/admin/login`

The backend maps those authenticated Fabric identities to the corresponding on-chain professional or patient role.

## Off-Chain Data Model

Stored off-chain:

- patient identity details
- medication list
- medical notes
- rich professional profile fields

Stored on-chain:

- `prescriptionId`
- `doctorIdentity`
- `patientIdentity`
- `pharmacistIdentity`
- encrypted payload hash
- encrypted payload CID
- QR hash
- status and timestamps
- audit events

## Validation

The following checks were run successfully in this workspace:

- backend module import check
- chaincode module load check

The frontend build is currently blocked in this Codex sandbox by an `esbuild` process-spawn permission error, so it should be verified once more directly on the host machine with:

```powershell
cd Frontend
npm run build
```

## Important Note

The code is wired for a real local Hyperledger Fabric network and real Pinata credentials, but this session did not boot Docker or push to Pinata directly. Final end-to-end verification still depends on running the local network and environment on your machine.
