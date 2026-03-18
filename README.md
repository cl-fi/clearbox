# ClearBox

### Transparent AI Judging with On-Chain Attestation on Sui

---

> *"The AI gave your project a 72. But who scored the AI?"*

More and more competitions use AI to judge submissions. But participants are left wondering: **Were the judging criteria really what they claimed? Could the organizer have tweaked the prompt after seeing the results?**

ClearBox makes AI judging **verifiable**. Every score is cryptographically signed and recorded on the Sui blockchain. Anyone can independently prove that the judging followed the published criteria — no trust required.

---

## How It Works

```
  Organizer                    ClearBox                         Sui Testnet
  ─────────                    ────────                         ───────────
      │                            │                                 │
      │  Define criteria + repos   │                                 │
      │ ─────────────────────────► │                                 │
      │                            │  Create competition on-chain    │
      │                            │ ──────────────────────────────► │
      │                            │                                 │
      │                            │  ┌─────────────────────────┐    │
      │                            │  │   Isolated Judging TEE  │    │
      │                            │  │                         │    │
      │                            │  │  1. Fetch README        │    │
      │                            │  │  2. Score with Gemini   │    │
      │                            │  │  3. Sign with Ed25519   │    │
      │                            │  └─────────────────────────┘    │
      │                            │                                 │
      │                            │  Submit signed scores on-chain  │
      │                            │ ──────────────────────────────► │
      │                            │       (signature verified       │
      │                            │        by Move contract)        │
      │                            │                                 │
```

**What gets verified on-chain:**

| Check | How |
|-------|-----|
| Prompt integrity | SHA-256 hash of the judging prompt is stored on-chain. Hash the published prompt yourself — it must match. |
| Score authenticity | Every score is Ed25519 signed by the judging service's ephemeral keypair. |
| Tamper-proof | The Move contract verifies the signature before accepting any result. Invalid signatures are rejected. |

---

## The Vision: Nautilus TEE

In production, the judging service runs inside a **Nautilus Nitro Enclave** (Trusted Execution Environment) on Sui. The enclave generates its keypair in hardware-isolated memory, and AWS provides a cryptographic attestation proving exactly what code is running — down to the byte.

For this demo, we implement the **same verification pattern** with a simulated TEE. The architecture is identical; swapping to a real Nautilus enclave requires zero code changes.

---

## Architecture

```
┌─────────────────┐      ┌──────────────────────┐      ┌─────────────────┐
│   React SPA     │◄────►│   Web Backend (API)   │─────►│  Sui Testnet    │
│   Tailwind CSS  │      │   Express/TypeScript   │      │  Move Contracts │
└─────────────────┘      └──────────┬─────────────┘      └─────────────────┘
                                    │
                                    ▼
                          ┌──────────────────────┐
                          │   Judging Service     │
                          │   (Simulated TEE)     │
                          │                       │
                          │  Ephemeral Ed25519    │
                          │  keypair (in-memory)  │
                          │  ────────────────     │
                          │  Fetches README       │
                          │  Calls Gemini API     │
                          │  Signs every result   │
                          └──────────────────────┘
```

| Component | Tech |
|-----------|------|
| Smart Contracts | Sui Move 2024 |
| Judging Service | TypeScript, Express, `@noble/ed25519`, Gemini API |
| Web Backend | TypeScript, Express, `@mysten/sui` SDK |
| Frontend | React, Vite, Tailwind CSS |
| Monorepo | pnpm workspaces |

---

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [pnpm](https://pnpm.io/) 8+
- [Sui CLI](https://docs.sui.io/guides/developer/getting-started/sui-install)
- A Sui Testnet wallet with SUI (use `sui client faucet`)
- A [Gemini API key](https://aistudio.google.com/apikey)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Deploy the Move contract

```bash
./scripts/deploy.sh
```

This publishes the contract to Sui Testnet and prints a `PACKAGE_ID`.

### 3. Configure environment

```bash
cp .env.example .env
```

Fill in:
```
GEMINI_API_KEY=your-gemini-api-key
SUI_PRIVATE_KEY=your-base64-encoded-sui-private-key
PACKAGE_ID=0x-from-deploy-script
```

### 4. Run

```bash
pnpm dev
```

This starts all three services in parallel:
- **Frontend** — http://localhost:5173
- **Backend** — http://localhost:3000
- **Judging Service** — http://localhost:3001

### 5. Try it

1. Open http://localhost:5173
2. Click **Create Competition**
3. Enter a name, judging criteria, and a few GitHub repo URLs
4. Click **Create & Start Judging**
5. View the scores and click **Verify on Chain** to see the on-chain attestation

---

## Project Structure

```
clearbox/
├── contracts/           # Sui Move smart contracts
│   └── sources/
│       ├── clearbox.move          # Competition, Submission, signature verification
│       └── clearbox_tests.move    # Move unit tests
├── judging-service/     # Simulated TEE — isolated scoring + signing
│   └── src/
│       ├── crypto.ts              # Ed25519 keypair, signing, payload hashing
│       ├── github.ts              # GitHub API README fetcher
│       ├── gemini.ts              # Gemini API scoring
│       └── index.ts               # Express server
├── backend/             # API server — orchestration + Sui interaction
│   └── src/
│       ├── store.ts               # In-memory competition store
│       ├── sui.ts                 # Sui transaction building
│       └── index.ts               # Express server
├── frontend/            # React SPA
│   └── src/
│       ├── pages/                 # Home, Create, Results
│       └── components/            # ScoreCard, VerifyPanel, etc.
└── scripts/
    └── deploy.sh                  # One-click contract deployment
```

---

## On-Chain Verification

Every result stored on Sui contains:

- **`prompt_hash`** — SHA-256 of the exact judging prompt
- **`enclave_pubkey`** — the judging service's Ed25519 public key
- **`signed_payload`** — the canonical JSON that was signed (includes scores, prompt hash, timestamp)
- **`signature`** — Ed25519 signature, verified by `sui::ed25519::ed25519_verify` before storage

The Move contract **rejects** any submission with an invalid signature. If the judging service is tampered with, the signature won't match and the results cannot be recorded.

---

## Built With

- [Sui](https://sui.io/) — Layer 1 blockchain
- [Sui Move](https://docs.sui.io/concepts/sui-move-concepts) — Smart contract language
- [Nautilus](https://docs.sui.io/concepts/cryptography/nautilus) — TEE framework for Sui (production path)
- [Gemini](https://ai.google.dev/) — AI model for scoring
- [React](https://react.dev/) + [Vite](https://vite.dev/) + [Tailwind CSS](https://tailwindcss.com/) — Frontend
- [Express](https://expressjs.com/) — Backend API
- [@noble/ed25519](https://github.com/paulmillr/noble-ed25519) — Cryptographic signing

---

## License

[MIT](./LICENSE)
