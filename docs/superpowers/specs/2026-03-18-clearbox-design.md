# ClearBox — Transparent AI Judging with On-Chain Attestation

## Overview

ClearBox is a hackathon demo that addresses a common pain point: "How do I know the AI judge isn't biased?" The judging code (prompt + scoring logic) runs inside an isolated judging service (simulating a TEE), and the attestation is recorded on Sui Testnet. Any participant can verify that the judging process strictly followed the published criteria and was not tampered with.

## Core Concept

Competition organizers define judging criteria (custom prompt) and select an AI model. The judging runs inside an isolated service that signs every result with an ephemeral Ed25519 keypair. Results and signatures are submitted on-chain, where a Move contract verifies them. Participants can independently verify that:

1. The prompt hash on-chain matches the published judging criteria
2. The scores were signed by the registered judging service
3. The signature is valid (verified by the Move contract)

In production, the judging service would run inside a Nautilus Nitro Enclave with hardware-backed attestation. For this demo, we implement the same verification pattern directly.

## Architecture

Three components:

```
┌─────────────────┐      ┌──────────────────────┐      ┌─────────────────┐
│   React SPA     │◄────►│   Web Backend (API)   │─────►│  Sui Testnet    │
│  (Frontend)     │      │   Express/TypeScript   │      │  (Move Contracts)│
└─────────────────┘      └──────────┬─────────────┘      └─────────────────┘
                                    │
                                    ▼
                          ┌──────────────────────┐
                          │  Judging Service      │
                          │  (Simulated TEE)      │
                          │  - Isolated keypair   │
                          │  - Fetches README     │
                          │  - Calls Gemini API   │
                          │  - Signs results      │
                          └──────────────────────┘
```

### Data Flow

1. Organizer creates competition via frontend (name, prompt, model, repo URLs)
2. Web backend stores competition data and triggers the judging service
3. Judging service: fetches each repo's README → sends to Gemini with the organizer's prompt → receives scores → signs the entire payload (prompt hash + scores + timestamp) with its keypair
4. Web backend receives signed results → submits them on-chain via a Sui transaction
5. Move contract verifies the Ed25519 signature against the registered public key, stores the results
6. Participants view scores on the frontend and click "Verify" to see the on-chain attestation

## Component Details

### 1. Judging Service (Simulated TEE)

A standalone TypeScript/Node.js HTTP server.

**Endpoints:**
- `POST /judge` — receives `{ prompt, model, repos: string[], competitionId }`, returns signed results
- `GET /public-key` — returns the service's Ed25519 public key

**Startup behavior:**
- Generates an Ed25519 keypair in memory (never persisted — simulates TEE isolation)

**Judging flow (`POST /judge`):**
1. For each repo URL, fetch README.md via GitHub API (`https://api.github.com/repos/{owner}/{repo}/readme`)
2. Construct the Gemini prompt: organizer's custom criteria + README content
3. Call Gemini API, parse response into structured scores: `{ criterion: string, score: number, comment: string }[]` plus overall score
4. Build deterministic payload: `{ competitionId, results: [...], prompt_hash (SHA-256), model, timestamp }`
5. Sign payload with Ed25519 private key
6. Return `{ payload, signature }`

**Prompt hash:** SHA-256 of the organizer's prompt, included in the signed payload. This is the key transparency mechanism.

### 2. Move Smart Contracts (Sui Testnet)

A single Move package `clearbox`.

**Objects:**

```
AdminCap { id: UID }
  — Created on publish, transferred to deployer

Competition {
    id: UID,
    name: String,
    prompt_hash: vector<u8>,   // SHA-256 of the judging prompt
    model: String,
    enclave_pubkey: vector<u8>, // Ed25519 public key of judging service
    status: u8,                 // 0=draft, 1=judging, 2=completed
    creator: address
}
  — Shared object, one per competition

Submission {
    id: UID,
    competition_id: ID,
    repo_url: String,
    scores: vector<Score>,
    overall_score: u64,
    signature: vector<u8>      // Ed25519 signature from judging service
}
  — One per judged repo

Score { criterion: String, score: u64, comment: String }
  — has copy, drop, store (no key)
```

**Functions:**
- `create_competition(name, prompt_hash, model, enclave_pubkey, ctx)` — creates and shares a Competition
- `submit_result(competition, repo_url, criteria, scores, comments, overall_score, signed_payload, signature, ctx)` — verifies Ed25519 signature against `competition.enclave_pubkey` using `sui::ed25519::ed25519_verify`, then creates Submission
- `update_status(cap, competition, new_status)` — marks competition as judging/completed

### 3. Web Backend (API Server)

TypeScript Express server.

**Endpoints:**

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/competitions` | Create a competition |
| `GET` | `/api/competitions` | List all competitions |
| `GET` | `/api/competitions/:id` | Get competition details + results |
| `POST` | `/api/competitions/:id/judge` | Trigger judging |
| `GET` | `/api/competitions/:id/verify` | Get on-chain attestation data |

**Responsibilities:**
1. Competition management — in-memory store (`Map<string, Competition>`)
2. Orchestration — calls judging service, submits results on-chain
3. Sui interaction — holds a funded Testnet keypair, uses `@mysten/sui` SDK
4. On startup, fetches judging service's public key via `GET /public-key`

### 4. Frontend (React SPA)

Three pages:

**Home / Competition List:**
- Shows all competitions with status (draft / judging / completed)
- "Create Competition" button

**Create Competition (Organizer):**
- Form: competition name, judging criteria prompt (textarea), AI model dropdown (Gemini enabled, Anthropic shown but disabled), repo URLs (add/remove)
- "Create & Start Judging" button → loading state → redirect to results

**Results & Verification (Participant):**
- Competition name, model, list of submissions with per-criterion scores and overall score
- "Verify on Chain" button per submission, expands to show:
  - Sui transaction digest (linked to explorer)
  - Prompt hash (SHA-256) with ability to compare against displayed prompt
  - Judging service public key
  - Signature (hex)
  - Verification status indicator

**Styling:** Tailwind CSS

**Wallet connection:** Not required for core flow (verification is read-only, backend holds signing key). Optional for visual flair.

## Tech Stack

| Component | Stack |
|-----------|-------|
| Move contracts | Sui Move 2024 edition |
| Judging service | TypeScript, Express, `@google/generative-ai`, `@noble/ed25519` |
| Web backend | TypeScript, Express, `@mysten/sui` SDK |
| Frontend | React, Vite, Tailwind CSS, `@mysten/dapp-kit-react` |
| Package manager | pnpm workspaces (monorepo) |

## Project Structure

```
clearbox/
├── contracts/                # Sui Move package
│   ├── Move.toml
│   └── sources/
│       └── clearbox.move
├── judging-service/          # Simulated TEE
│   ├── package.json
│   └── src/
│       └── index.ts
├── backend/                  # Web API server
│   ├── package.json
│   └── src/
│       └── index.ts
├── frontend/                 # React SPA
│   ├── package.json
│   └── src/
│       ├── App.tsx
│       ├── pages/
│       └── components/
└── package.json              # Root workspace (pnpm)
```

## What Participants Verify

1. **Prompt integrity** — SHA-256 hash on-chain matches the published judging criteria
2. **Service identity** — public key on-chain belongs to the registered judging service
3. **Score authenticity** — each submission's Ed25519 signature verifies against that public key
4. **Payload completeness** — the signed payload includes prompt hash, scores, and timestamp, proving the scores came from the registered service running the published criteria

## Production Path

In production, the judging service would run inside a Nautilus Nitro Enclave:
- Ephemeral keypair generated in hardware-isolated memory
- PCR values (cryptographic hashes of the enclave image) registered on-chain
- AWS-signed attestation document verified by the Nautilus Move package
- Swap `run-debug` for `run` on a real Nitro Enclave — zero code changes needed
