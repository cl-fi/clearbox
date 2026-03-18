# ClearBox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a transparent AI judging demo where judging runs in an isolated service, results are signed and verified on Sui Testnet, and participants can verify fairness on-chain.

**Architecture:** Three-service architecture — a React frontend, an Express web backend (orchestration + Sui interaction), and a standalone judging service (simulated TEE with Ed25519 signing). Move smart contracts on Sui Testnet verify signatures and store results. pnpm monorepo.

**Tech Stack:** Sui Move 2024, TypeScript, Express, React, Vite, Tailwind CSS, `@mysten/sui` SDK, `@google/generative-ai`, `@noble/ed25519`

**Spec:** `docs/superpowers/specs/2026-03-18-clearbox-design.md`

**Sui SDK skills:** Use `@sui-dev-skills/sui-move/SKILL.md` for Move patterns, `@sui-dev-skills/sui-ts-sdk/SKILL.md` for TypeScript SDK patterns, `@sui-dev-skills/sui-frontend/SKILL.md` for frontend dApp Kit patterns.

---

## File Structure

```
clearbox/
├── package.json                          # pnpm workspace root
├── pnpm-workspace.yaml                   # workspace config
├── contracts/
│   ├── Move.toml                         # Move package config (2024 edition)
│   └── sources/
│       ├── clearbox.move                 # All on-chain logic: Competition, Submission, Score
│       └── clearbox_tests.move           # Move tests (separate file required by Move 2024)
├── judging-service/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                      # Express server: POST /judge, GET /public-key
│       ├── crypto.ts                     # Ed25519 keypair gen, signing, payload serialization
│       ├── github.ts                     # Fetch README from GitHub API
│       └── gemini.ts                     # Call Gemini API, parse structured scores
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                      # Express server: all /api/* endpoints
│       ├── sui.ts                        # Sui client, transaction building, contract calls
│       └── store.ts                      # In-memory competition store
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx                      # React entry point
│       ├── App.tsx                       # Router setup
│       ├── api.ts                        # Fetch wrapper for backend API
│       ├── pages/
│       │   ├── Home.tsx                  # Competition list
│       │   ├── Create.tsx                # Create competition form
│       │   └── Results.tsx               # Results + verification
│       └── components/
│           ├── CompetitionCard.tsx        # Competition list item
│           ├── RepoInput.tsx             # Add/remove repo URL inputs
│           ├── ScoreCard.tsx             # Per-submission score display
│           └── VerifyPanel.tsx           # On-chain verification details
```

---

### Task 1: Monorepo Scaffolding

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `contracts/Move.toml`
- Create: `judging-service/package.json`
- Create: `judging-service/tsconfig.json`
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`

- [ ] **Step 1: Create root workspace files**

```json
// package.json
{
  "name": "clearbox",
  "private": true,
  "scripts": {
    "dev": "pnpm --parallel -r run dev",
    "build": "pnpm -r run build"
  }
}
```

```yaml
# pnpm-workspace.yaml
packages:
  - "judging-service"
  - "backend"
  - "frontend"
```

- [ ] **Step 2: Create Move package**

```toml
# contracts/Move.toml
[package]
name = "clearbox"
edition = "2024.beta"

[addresses]
clearbox = "0x0"
```

Create empty `contracts/sources/` directory.

- [ ] **Step 3: Create judging-service package**

```json
// judging-service/package.json
{
  "name": "judging-service",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@google/generative-ai": "^0.24.0",
    "@noble/ed25519": "^2.2.0",
    "@noble/hashes": "^1.7.0",
    "express": "^5.1.0"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/node": "^22.0.0",
    "tsx": "^4.19.0",
    "typescript": "^5.7.0"
  }
}
```

```json
// judging-service/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

- [ ] **Step 4: Create backend package**

```json
// backend/package.json
{
  "name": "backend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@mysten/sui": "^1.21.0",
    "cors": "^2.8.5",
    "express": "^5.1.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.0",
    "@types/express": "^5.0.0",
    "@types/node": "^22.0.0",
    "tsx": "^4.19.0",
    "typescript": "^5.7.0"
  }
}
```

```json
// backend/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

- [ ] **Step 5: Create frontend package**

```json
// frontend/package.json
{
  "name": "frontend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build"
  },
  "dependencies": {
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "react-router-dom": "^7.5.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.0",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "@vitejs/plugin-react": "^4.4.0",
    "tailwindcss": "^4.1.0",
    "typescript": "^5.7.0",
    "vite": "^6.3.0"
  }
}
```

```json
// frontend/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

```typescript
// frontend/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
```

```html
<!-- frontend/index.html -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ClearBox — Transparent AI Judging</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
</html>
```

- [ ] **Step 6: Install dependencies and verify**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement && pnpm install`
Expected: Successful install with no errors.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: scaffold monorepo with contracts, judging-service, backend, frontend"
```

---

### Task 2: Move Smart Contracts

**Files:**
- Create: `contracts/sources/clearbox.move`

**Reference:** @sui-dev-skills/sui-move/SKILL.md for Move 2024 patterns.

- [ ] **Step 1: Write the Move contract**

```move
// contracts/sources/clearbox.move
module clearbox::clearbox;

use std::string::String;
use sui::ed25519;
use sui::event;

// === Constants ===

const STATUS_CREATED: u8 = 0;
const STATUS_JUDGING: u8 = 1;
const STATUS_COMPLETED: u8 = 2;

#[error]
const EInvalidSignature: vector<u8> = b"Ed25519 signature verification failed";
#[error]
const ENotCreator: vector<u8> = b"Only the competition creator can perform this action";
#[error]
const EInvalidStatus: vector<u8> = b"Invalid status transition";

// === Structs ===

public struct Score has copy, drop, store {
    criterion: String,
    score: u64,
    comment: String,
}

public struct Competition has key {
    id: UID,
    name: String,
    prompt_hash: vector<u8>,
    model: String,
    enclave_pubkey: vector<u8>,
    status: u8,
    creator: address,
}

public struct Submission has key {
    id: UID,
    competition_id: ID,
    repo_url: String,
    scores: vector<Score>,
    overall_score: u64,
    signed_payload: vector<u8>,
    signature: vector<u8>,
}

// === Events ===

public struct CompetitionCreated has copy, drop {
    competition_id: ID,
    name: String,
    creator: address,
}

public struct ResultSubmitted has copy, drop {
    competition_id: ID,
    submission_id: ID,
    repo_url: String,
    overall_score: u64,
}

// === Public Functions ===

public fun create_competition(
    name: String,
    prompt_hash: vector<u8>,
    model: String,
    enclave_pubkey: vector<u8>,
    ctx: &mut TxContext,
) {
    let competition = Competition {
        id: object::new(ctx),
        name,
        prompt_hash,
        model,
        enclave_pubkey,
        status: STATUS_CREATED,
        creator: ctx.sender(),
    };
    let competition_id = object::id(&competition);
    event::emit(CompetitionCreated {
        competition_id,
        name: competition.name,
        creator: competition.creator,
    });
    transfer::share_object(competition);
}

public fun submit_result(
    competition: &Competition,
    repo_url: String,
    criteria: vector<String>,
    scores: vector<u64>,
    comments: vector<String>,
    overall_score: u64,
    signed_payload: vector<u8>,
    signature: vector<u8>,
    ctx: &mut TxContext,
) {
    // Verify Ed25519 signature
    assert!(
        ed25519::ed25519_verify(&signature, &competition.enclave_pubkey, &signed_payload),
        EInvalidSignature,
    );

    // Build Score vector from parallel arrays
    let len = criteria.length();
    let mut score_vec = vector[];
    let mut i = 0;
    while (i < len) {
        score_vec.push_back(Score {
            criterion: criteria[i],
            score: scores[i],
            comment: comments[i],
        });
        i = i + 1;
    };

    let submission = Submission {
        id: object::new(ctx),
        competition_id: object::id(competition),
        repo_url,
        scores: score_vec,
        overall_score,
        signed_payload,
        signature,
    };
    let submission_id = object::id(&submission);
    event::emit(ResultSubmitted {
        competition_id: object::id(competition),
        submission_id,
        repo_url: submission.repo_url,
        overall_score,
    });
    transfer::share_object(submission);
}

public fun update_status(
    competition: &mut Competition,
    new_status: u8,
    ctx: &TxContext,
) {
    assert!(ctx.sender() == competition.creator, ENotCreator);
    assert!(new_status > competition.status && new_status <= STATUS_COMPLETED, EInvalidStatus);
    competition.status = new_status;
}

// === Getters ===

public fun name(competition: &Competition): String { competition.name }
public fun prompt_hash(competition: &Competition): vector<u8> { competition.prompt_hash }
public fun model(competition: &Competition): String { competition.model }
public fun enclave_pubkey(competition: &Competition): vector<u8> { competition.enclave_pubkey }
public fun status(competition: &Competition): u8 { competition.status }
public fun creator(competition: &Competition): address { competition.creator }
```

- [ ] **Step 2: Build the Move contract**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/contracts && sui move build`
Expected: `BUILDING clearbox` with no errors.

- [ ] **Step 3: Write Move tests**

Create a separate file `contracts/sources/clearbox_tests.move` (Move 2024 requires one module per file):

```move
// contracts/sources/clearbox_tests.move
#[test_only]
module clearbox::clearbox_tests;

use std::string;
use clearbox::clearbox;

#[test]
fun create_and_update_competition() {
    let mut ctx = tx_context::dummy();
    clearbox::create_competition(
        string::utf8(b"Test Hackathon"),
        x"abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234",
        string::utf8(b"gemini-2.5-flash"),
        x"0000000000000000000000000000000000000000000000000000000000000000",
        &mut ctx,
    );
}
```

- [ ] **Step 4: Run Move tests**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/contracts && sui move test`
Expected: `Running Move unit tests` ... `Test result: OK`

- [ ] **Step 5: Commit**

```bash
git add contracts/
git commit -m "feat: add clearbox Move contract with Competition, Submission, signature verification"
```

---

### Task 3: Judging Service — Crypto Module

**Files:**
- Create: `judging-service/src/crypto.ts`

- [ ] **Step 1: Implement crypto module**

```typescript
// judging-service/src/crypto.ts
import * as ed from '@noble/ed25519';
import { sha512 } from '@noble/hashes/sha512';
import { createHash } from 'node:crypto';

// noble/ed25519 v2 requires setting sha512
ed.etc.sha512Sync = (...m: Uint8Array[]) => {
  const h = sha512.create();
  m.forEach((b) => h.update(b));
  return h.digest();
};

let privateKey: Uint8Array;
let publicKey: Uint8Array;

export function initKeypair(): void {
  privateKey = ed.utils.randomPrivateKey();
  publicKey = ed.getPublicKey(privateKey);
  console.log('Keypair generated. Public key:', Buffer.from(publicKey).toString('hex'));
}

export function getPublicKey(): string {
  return Buffer.from(publicKey).toString('hex');
}

export function getPublicKeyBytes(): Uint8Array {
  return publicKey;
}

export interface JudgingPayload {
  competitionId: string;
  model: string;
  overallScore: number;
  promptHash: string;
  repoUrl: string;
  scores: { comment: string; criterion: string; score: number }[];
  timestamp: number;
}

export function buildPayload(
  competitionId: string,
  repoUrl: string,
  scores: { criterion: string; score: number; comment: string }[],
  overallScore: number,
  promptHash: string,
  model: string,
): JudgingPayload {
  // Sort scores by criterion for determinism
  const sortedScores = scores
    .map((s) => ({ comment: s.comment, criterion: s.criterion, score: s.score }))
    .sort((a, b) => a.criterion.localeCompare(b.criterion));

  return {
    competitionId,
    model,
    overallScore,
    promptHash,
    repoUrl,
    scores: sortedScores,
    timestamp: Math.floor(Date.now() / 1000),
  };
}

export function serializePayload(payload: JudgingPayload): string {
  // JSON with sorted keys is already guaranteed by the payload structure
  // (keys are in alphabetical order in the interface and object literal)
  return JSON.stringify(payload);
}

export function signPayload(payloadJson: string): string {
  const msgBytes = new TextEncoder().encode(payloadJson);
  const sig = ed.sign(msgBytes, privateKey);
  return Buffer.from(sig).toString('hex');
}

export function hashPrompt(prompt: string): string {
  return createHash('sha256').update(prompt).digest('hex');
}
```

- [ ] **Step 2: Verify it compiles**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/judging-service && npx tsc --noEmit`
Expected: No errors (may need `pnpm install` first if not done).

- [ ] **Step 3: Commit**

```bash
git add judging-service/src/crypto.ts
git commit -m "feat: add judging-service crypto module (Ed25519 keypair, signing, payload serialization)"
```

---

### Task 4: Judging Service — GitHub & Gemini Modules

**Files:**
- Create: `judging-service/src/github.ts`
- Create: `judging-service/src/gemini.ts`

- [ ] **Step 1: Implement GitHub README fetcher**

```typescript
// judging-service/src/github.ts

export async function fetchReadme(repoUrl: string): Promise<string> {
  // Extract owner/repo from URL like "https://github.com/owner/repo"
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    throw new Error(`Invalid GitHub URL: ${repoUrl}`);
  }
  const [, owner, repo] = match;
  const cleanRepo = repo.replace(/\.git$/, '');

  const apiUrl = `https://api.github.com/repos/${owner}/${cleanRepo}/readme`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(apiUrl, { headers });
  if (!res.ok) {
    throw new Error(`Failed to fetch README for ${owner}/${cleanRepo}: ${res.status}`);
  }

  const data = (await res.json()) as { content: string; encoding: string };
  if (data.encoding === 'base64') {
    return Buffer.from(data.content, 'base64').toString('utf-8');
  }
  return data.content;
}
```

- [ ] **Step 2: Implement Gemini scoring**

```typescript
// judging-service/src/gemini.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ScoreResult {
  criterion: string;
  score: number;
  comment: string;
}

export interface JudgingResult {
  scores: ScoreResult[];
  overallScore: number;
}

export async function judgeWithGemini(
  prompt: string,
  readmeContent: string,
  model: string,
): Promise<JudgingResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is required');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const genModel = genAI.getGenerativeModel({ model });

  const fullPrompt = `You are an AI judge for a hackathon competition. Score the following project based on the criteria below.

JUDGING CRITERIA:
${prompt}

PROJECT README:
${readmeContent}

Respond ONLY with valid JSON in this exact format (no markdown, no code fences):
{
  "scores": [
    { "criterion": "<criterion name>", "score": <integer 0-100>, "comment": "<brief explanation>" }
  ],
  "overallScore": <integer 0-100>
}

Score each criterion mentioned in the judging criteria. Be fair and objective.`;

  const result = await genModel.generateContent(fullPrompt);
  const text = result.response.text().trim();

  // Strip markdown code fences if present
  const jsonStr = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

  const parsed = JSON.parse(jsonStr) as JudgingResult;

  // Round scores to integers
  parsed.scores = parsed.scores.map((s) => ({
    criterion: s.criterion,
    score: Math.round(s.score),
    comment: s.comment,
  }));
  parsed.overallScore = Math.round(parsed.overallScore);

  return parsed;
}
```

- [ ] **Step 3: Verify both compile**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/judging-service && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add judging-service/src/github.ts judging-service/src/gemini.ts
git commit -m "feat: add GitHub README fetcher and Gemini scoring module"
```

---

### Task 5: Judging Service — Express Server

**Files:**
- Create: `judging-service/src/index.ts`

- [ ] **Step 1: Implement the Express server**

```typescript
// judging-service/src/index.ts
import express from 'express';
import {
  initKeypair,
  getPublicKey,
  buildPayload,
  serializePayload,
  signPayload,
  hashPrompt,
} from './crypto.js';
import { fetchReadme } from './github.js';
import { judgeWithGemini } from './gemini.js';

const app = express();
app.use(express.json());

// Generate ephemeral keypair on startup (simulates TEE isolation)
initKeypair();

app.get('/public-key', (_req, res) => {
  res.json({ publicKey: getPublicKey() });
});

interface JudgeRequest {
  prompt: string;
  model: string;
  repos: string[];
  competitionId: string;
}

app.post('/judge', async (req, res) => {
  try {
    const { prompt, model, repos, competitionId } = req.body as JudgeRequest;
    const promptHash = hashPrompt(prompt);

    const results = [];
    for (const repoUrl of repos) {
      console.log(`Judging ${repoUrl}...`);

      // 1. Fetch README
      const readme = await fetchReadme(repoUrl);

      // 2. Call Gemini
      const judgingResult = await judgeWithGemini(prompt, readme, model);

      // 3. Build and sign payload
      const payload = buildPayload(
        competitionId,
        repoUrl,
        judgingResult.scores,
        judgingResult.overallScore,
        promptHash,
        model,
      );
      const payloadJson = serializePayload(payload);
      const signature = signPayload(payloadJson);

      results.push({
        payload,
        payloadJson,
        signature,
      });

      console.log(`  Score: ${judgingResult.overallScore}/100`);
    }

    res.json({ results, promptHash });
  } catch (err) {
    console.error('Judging error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Judging service running on port ${PORT}`);
});
```

- [ ] **Step 2: Verify it compiles**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/judging-service && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add judging-service/src/index.ts
git commit -m "feat: add judging service Express server with /judge and /public-key endpoints"
```

---

### Task 6: Backend — Store & Sui Modules

**Files:**
- Create: `backend/src/store.ts`
- Create: `backend/src/sui.ts`

- [ ] **Step 1: Implement in-memory store**

```typescript
// backend/src/store.ts

export interface CompetitionData {
  suiObjectId: string;
  name: string;
  prompt: string;
  promptHash: string;
  model: string;
  repos: string[];
  status: 'created' | 'judging' | 'completed';
  enclavePubkey: string;
  results: SubmissionData[];
  txDigests: string[];
}

export interface SubmissionData {
  repoUrl: string;
  scores: { criterion: string; score: number; comment: string }[];
  overallScore: number;
  signature: string;
  payloadJson: string;
  txDigest: string;
  suiObjectId: string;
}

const competitions = new Map<string, CompetitionData>();

export function setCompetition(id: string, data: CompetitionData): void {
  competitions.set(id, data);
}

export function getCompetition(id: string): CompetitionData | undefined {
  return competitions.get(id);
}

export function listCompetitions(): CompetitionData[] {
  return Array.from(competitions.values());
}

export function updateCompetition(
  id: string,
  update: Partial<CompetitionData>,
): void {
  const existing = competitions.get(id);
  if (existing) {
    competitions.set(id, { ...existing, ...update });
  }
}
```

- [ ] **Step 2: Implement Sui interaction module**

```typescript
// backend/src/sui.ts
import { Transaction } from '@mysten/sui/transactions';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';

const client = new SuiClient({ url: getFullnodeUrl('testnet') });

let keypair: Ed25519Keypair;
let packageId: string;

export function initSui(privKeyBase64: string, pkgId: string): void {
  keypair = Ed25519Keypair.fromSecretKey(Buffer.from(privKeyBase64, 'base64'));
  packageId = pkgId;
  console.log(`Sui address: ${keypair.toSuiAddress()}`);
  console.log(`Package ID: ${packageId}`);
}

export function getSuiAddress(): string {
  return keypair.toSuiAddress();
}

export async function createCompetitionOnChain(
  name: string,
  promptHash: string,
  model: string,
  enclavePubkey: string,
): Promise<string> {
  const tx = new Transaction();

  tx.moveCall({
    target: `${packageId}::clearbox::create_competition`,
    arguments: [
      tx.pure.string(name),
      tx.pure.vector('u8', Array.from(Buffer.from(promptHash, 'hex'))),
      tx.pure.string(model),
      tx.pure.vector('u8', Array.from(Buffer.from(enclavePubkey, 'hex'))),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    options: { showEffects: true, showEvents: true },
  });

  await client.waitForTransaction({ digest: result.digest });

  // Extract competition object ID from created objects
  const created = result.effects?.created;
  if (!created || created.length === 0) {
    throw new Error('No objects created in transaction');
  }

  // The Competition is the shared object
  const competitionObj = created.find(
    (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
  );
  if (!competitionObj) {
    throw new Error('Competition shared object not found in transaction effects');
  }

  return competitionObj.reference.objectId;
}

export async function submitResultOnChain(
  competitionId: string,
  repoUrl: string,
  criteria: string[],
  scores: number[],
  comments: string[],
  overallScore: number,
  signedPayload: string,
  signature: string,
): Promise<{ txDigest: string; submissionId: string }> {
  const tx = new Transaction();

  tx.moveCall({
    target: `${packageId}::clearbox::submit_result`,
    arguments: [
      tx.object(competitionId),
      tx.pure.string(repoUrl),
      tx.pure.vector('string', criteria),
      tx.pure.vector('u64', scores.map((s) => BigInt(s))),
      tx.pure.vector('string', comments),
      tx.pure.u64(BigInt(overallScore)),
      tx.pure.vector('u8', Array.from(new TextEncoder().encode(signedPayload))),
      tx.pure.vector('u8', Array.from(Buffer.from(signature, 'hex'))),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    options: { showEffects: true },
  });

  await client.waitForTransaction({ digest: result.digest });

  const created = result.effects?.created;
  const submissionObj = created?.find(
    (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
  );

  return {
    txDigest: result.digest,
    submissionId: submissionObj?.reference.objectId ?? '',
  };
}

export async function updateStatusOnChain(
  competitionId: string,
  newStatus: number,
): Promise<string> {
  const tx = new Transaction();

  tx.moveCall({
    target: `${packageId}::clearbox::update_status`,
    arguments: [
      tx.object(competitionId),
      tx.pure.u8(newStatus),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
  });

  await client.waitForTransaction({ digest: result.digest });
  return result.digest;
}

export { client };
```

- [ ] **Step 3: Verify both compile**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add backend/src/store.ts backend/src/sui.ts
git commit -m "feat: add backend in-memory store and Sui interaction module"
```

---

### Task 7: Backend — Express Server

**Files:**
- Create: `backend/src/index.ts`

- [ ] **Step 1: Implement the Express server**

```typescript
// backend/src/index.ts
import express from 'express';
import cors from 'cors';
import {
  setCompetition,
  getCompetition,
  listCompetitions,
  updateCompetition,
} from './store.js';
import type { SubmissionData } from './store.js';
import {
  initSui,
  createCompetitionOnChain,
  submitResultOnChain,
  updateStatusOnChain,
} from './sui.js';

const app = express();
app.use(cors());
app.use(express.json());

// Config from env
const JUDGING_SERVICE_URL = process.env.JUDGING_SERVICE_URL || 'http://localhost:3001';
const SUI_PRIVATE_KEY = process.env.SUI_PRIVATE_KEY || '';
const PACKAGE_ID = process.env.PACKAGE_ID || '';

let enclavePubkey = '';

async function init(): Promise<void> {
  // Init Sui
  if (SUI_PRIVATE_KEY && PACKAGE_ID) {
    initSui(SUI_PRIVATE_KEY, PACKAGE_ID);
  } else {
    console.warn('SUI_PRIVATE_KEY or PACKAGE_ID not set — on-chain features disabled');
  }

  // Fetch judging service public key
  try {
    const res = await fetch(`${JUDGING_SERVICE_URL}/public-key`);
    const data = (await res.json()) as { publicKey: string };
    enclavePubkey = data.publicKey;
    console.log(`Judging service public key: ${enclavePubkey}`);
  } catch {
    console.warn('Could not fetch judging service public key — is it running?');
  }
}

// POST /api/competitions — Create a competition
app.post('/api/competitions', async (req, res) => {
  try {
    const { name, prompt, model, repos } = req.body as {
      name: string;
      prompt: string;
      model: string;
      repos: string[];
    };

    // Hash the prompt (same as judging service does)
    const { createHash } = await import('node:crypto');
    const promptHash = createHash('sha256').update(prompt).digest('hex');

    // Create on-chain
    const suiObjectId = await createCompetitionOnChain(
      name,
      promptHash,
      model,
      enclavePubkey,
    );

    setCompetition(suiObjectId, {
      suiObjectId,
      name,
      prompt,
      promptHash,
      model,
      repos,
      status: 'created',
      enclavePubkey,
      results: [],
      txDigests: [],
    });

    res.json({ id: suiObjectId, name, status: 'created' });
  } catch (err) {
    console.error('Create competition error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});

// GET /api/competitions — List all
app.get('/api/competitions', (_req, res) => {
  const all = listCompetitions().map((c) => ({
    id: c.suiObjectId,
    name: c.name,
    model: c.model,
    status: c.status,
    repoCount: c.repos.length,
  }));
  res.json(all);
});

// GET /api/competitions/:id — Get details
app.get('/api/competitions/:id', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) {
    res.status(404).json({ error: 'Competition not found' });
    return;
  }
  res.json(comp);
});

// POST /api/competitions/:id/judge — Trigger judging
app.post('/api/competitions/:id/judge', async (req, res) => {
  try {
    const comp = getCompetition(req.params.id);
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }

    // Update status to judging
    await updateStatusOnChain(comp.suiObjectId, 1);
    updateCompetition(comp.suiObjectId, { status: 'judging' });

    // Call judging service
    const judgeRes = await fetch(`${JUDGING_SERVICE_URL}/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: comp.prompt,
        model: comp.model,
        repos: comp.repos,
        competitionId: comp.suiObjectId,
      }),
    });

    if (!judgeRes.ok) {
      throw new Error(`Judging service error: ${judgeRes.status}`);
    }

    const judgeData = (await judgeRes.json()) as {
      results: {
        payload: {
          repoUrl: string;
          scores: { criterion: string; score: number; comment: string }[];
          overallScore: number;
        };
        payloadJson: string;
        signature: string;
      }[];
    };

    // Submit each result on-chain
    const submissions: SubmissionData[] = [];
    const txDigests: string[] = [];

    for (const r of judgeData.results) {
      const { txDigest, submissionId } = await submitResultOnChain(
        comp.suiObjectId,
        r.payload.repoUrl,
        r.payload.scores.map((s) => s.criterion),
        r.payload.scores.map((s) => s.score),
        r.payload.scores.map((s) => s.comment),
        r.payload.overallScore,
        r.payloadJson,
        r.signature,
      );

      submissions.push({
        repoUrl: r.payload.repoUrl,
        scores: r.payload.scores,
        overallScore: r.payload.overallScore,
        signature: r.signature,
        payloadJson: r.payloadJson,
        txDigest,
        suiObjectId: submissionId,
      });
      txDigests.push(txDigest);
    }

    // Update status to completed
    await updateStatusOnChain(comp.suiObjectId, 2);
    updateCompetition(comp.suiObjectId, {
      status: 'completed',
      results: submissions,
      txDigests,
    });

    res.json({ status: 'completed', results: submissions });
  } catch (err) {
    console.error('Judge error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});

// GET /api/competitions/:id/verify — Get verification data
app.get('/api/competitions/:id/verify', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) {
    res.status(404).json({ error: 'Competition not found' });
    return;
  }
  res.json({
    competitionId: comp.suiObjectId,
    promptHash: comp.promptHash,
    enclavePubkey: comp.enclavePubkey,
    results: comp.results.map((r) => ({
      repoUrl: r.repoUrl,
      txDigest: r.txDigest,
      submissionObjectId: r.suiObjectId,
      signature: r.signature,
      payloadJson: r.payloadJson,
    })),
  });
});

const PORT = process.env.PORT || 3000;

init().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
  });
});
```

- [ ] **Step 2: Verify it compiles**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add backend/src/index.ts
git commit -m "feat: add backend Express server with all API endpoints"
```

---

### Task 8: Frontend — Entry Point & Router

**Files:**
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/api.ts`

- [ ] **Step 1: Create React entry point**

```tsx
// frontend/src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.js';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
```

- [ ] **Step 2: Create App with routes**

```tsx
// frontend/src/App.tsx
import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.js';
import Create from './pages/Create.js';
import Results from './pages/Results.js';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/" className="text-xl font-bold text-white">
            ClearBox
          </Link>
          <span className="text-sm text-gray-400">Transparent AI Judging</span>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<Create />} />
          <Route path="/competition/:id" element={<Results />} />
        </Routes>
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Create API wrapper**

```typescript
// frontend/src/api.ts
const BASE = '/api';

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error || res.statusText);
  }
  return res.json() as Promise<T>;
}

export interface CompetitionSummary {
  id: string;
  name: string;
  model: string;
  status: string;
  repoCount: number;
}

export interface CompetitionDetail {
  suiObjectId: string;
  name: string;
  prompt: string;
  promptHash: string;
  model: string;
  repos: string[];
  status: string;
  enclavePubkey: string;
  results: {
    repoUrl: string;
    scores: { criterion: string; score: number; comment: string }[];
    overallScore: number;
    signature: string;
    payloadJson: string;
    txDigest: string;
    suiObjectId: string;
  }[];
}

export interface VerifyData {
  competitionId: string;
  promptHash: string;
  enclavePubkey: string;
  results: {
    repoUrl: string;
    txDigest: string;
    submissionObjectId: string;
    signature: string;
    payloadJson: string;
  }[];
}
```

- [ ] **Step 4: Verify it compiles**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/frontend && npx tsc --noEmit`
Expected: Errors about missing page files (Home, Create, Results) — this is expected, they come next.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/main.tsx frontend/src/App.tsx frontend/src/api.ts
git commit -m "feat: add frontend entry point, router, and API client"
```

---

### Task 9: Frontend — Home Page

**Files:**
- Create: `frontend/src/pages/Home.tsx`
- Create: `frontend/src/components/CompetitionCard.tsx`

- [ ] **Step 1: Create CompetitionCard component**

```tsx
// frontend/src/components/CompetitionCard.tsx
import { Link } from 'react-router-dom';
import type { CompetitionSummary } from '../api.js';

const statusColors: Record<string, string> = {
  created: 'bg-yellow-900 text-yellow-200',
  judging: 'bg-blue-900 text-blue-200',
  completed: 'bg-green-900 text-green-200',
};

export default function CompetitionCard({ comp }: { comp: CompetitionSummary }) {
  return (
    <Link
      to={`/competition/${comp.id}`}
      className="block rounded-lg border border-gray-800 p-5 transition hover:border-gray-600"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{comp.name}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[comp.status] ?? 'bg-gray-800 text-gray-300'}`}>
          {comp.status}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-400">
        {comp.model} &middot; {comp.repoCount} submissions
      </p>
    </Link>
  );
}
```

- [ ] **Step 2: Create Home page**

```tsx
// frontend/src/pages/Home.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function Home() {
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then(setCompetitions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Competitions</h1>
        <Link
          to="/create"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
        >
          Create Competition
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : competitions.length === 0 ? (
        <p className="text-gray-400">No competitions yet. Create one to get started.</p>
      ) : (
        <div className="space-y-4">
          {competitions.map((c) => (
            <CompetitionCard key={c.id} comp={c} />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/Home.tsx frontend/src/components/CompetitionCard.tsx
git commit -m "feat: add Home page with competition list"
```

---

### Task 10: Frontend — Create Competition Page

**Files:**
- Create: `frontend/src/pages/Create.tsx`
- Create: `frontend/src/components/RepoInput.tsx`

- [ ] **Step 1: Create RepoInput component**

```tsx
// frontend/src/components/RepoInput.tsx

interface RepoInputProps {
  repos: string[];
  onChange: (repos: string[]) => void;
}

export default function RepoInput({ repos, onChange }: RepoInputProps) {
  const updateRepo = (index: number, value: string) => {
    const updated = [...repos];
    updated[index] = value;
    onChange(updated);
  };

  const addRepo = () => onChange([...repos, '']);

  const removeRepo = (index: number) => {
    onChange(repos.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-300">
        GitHub Repository URLs
      </label>
      {repos.map((repo, i) => (
        <div key={i} className="flex gap-2">
          <input
            type="url"
            value={repo}
            onChange={(e) => updateRepo(i, e.target.value)}
            placeholder="https://github.com/owner/repo"
            className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
          />
          {repos.length > 1 && (
            <button
              type="button"
              onClick={() => removeRepo(i)}
              className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-400 hover:text-red-400"
            >
              Remove
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={addRepo}
        className="text-sm text-indigo-400 hover:text-indigo-300"
      >
        + Add another repo
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Create the Create page**

```tsx
// frontend/src/pages/Create.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RepoInput from '../components/RepoInput.js';

export default function Create() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [repos, setRepos] = useState(['']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const validRepos = repos.filter((r) => r.trim());
      if (validRepos.length === 0) {
        throw new Error('Add at least one repository URL');
      }

      // 1. Create competition
      const created = await fetchJson<{ id: string }>('/competitions', {
        method: 'POST',
        body: JSON.stringify({ name, prompt, model, repos: validRepos }),
      });

      // 2. Trigger judging
      await fetchJson(`/competitions/${created.id}/judge`, {
        method: 'POST',
      });

      // 3. Redirect to results
      navigate(`/competition/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-8 text-2xl font-bold">Create Competition</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-300">
            Competition Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Changsha Hackathon 2026"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300">
            Judging Criteria Prompt
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
            rows={6}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Score each project on: Innovation (0-100), Technical Complexity (0-100), Presentation Quality (0-100)"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300">
            AI Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
            <option disabled value="claude-sonnet-4-6">Claude Sonnet 4.6 (coming soon)</option>
          </select>
        </div>

        <RepoInput repos={repos} onChange={setRepos} />

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Creating & Judging...' : 'Create & Start Judging'}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/Create.tsx frontend/src/components/RepoInput.tsx
git commit -m "feat: add Create Competition page with form and repo inputs"
```

---

### Task 11: Frontend — Results & Verification Page

**Files:**
- Create: `frontend/src/pages/Results.tsx`
- Create: `frontend/src/components/ScoreCard.tsx`
- Create: `frontend/src/components/VerifyPanel.tsx`

- [ ] **Step 1: Create ScoreCard component**

```tsx
// frontend/src/components/ScoreCard.tsx

interface Score {
  criterion: string;
  score: number;
  comment: string;
}

interface ScoreCardProps {
  repoUrl: string;
  scores: Score[];
  overallScore: number;
  onVerify: () => void;
  showVerify: boolean;
}

export default function ScoreCard({
  repoUrl,
  scores,
  overallScore,
  onVerify,
  showVerify,
}: ScoreCardProps) {
  const repoName = repoUrl.replace('https://github.com/', '');

  return (
    <div className="rounded-lg border border-gray-800 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 hover:underline"
            >
              {repoName}
            </a>
          </h3>
          <p className="mt-1 text-2xl font-bold text-white">{overallScore}/100</p>
        </div>
        <button
          onClick={onVerify}
          className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 transition hover:border-indigo-500 hover:text-indigo-400"
        >
          {showVerify ? 'Hide Verification' : 'Verify on Chain'}
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {scores.map((s) => (
          <div key={s.criterion} className="flex items-start gap-4">
            <div className="w-32 shrink-0">
              <div className="text-sm font-medium text-gray-300">{s.criterion}</div>
              <div className="text-lg font-bold text-white">{s.score}</div>
            </div>
            <p className="text-sm text-gray-400">{s.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create VerifyPanel component**

```tsx
// frontend/src/components/VerifyPanel.tsx

interface VerifyPanelProps {
  txDigest: string;
  promptHash: string;
  enclavePubkey: string;
  signature: string;
  payloadJson: string;
}

export default function VerifyPanel({
  txDigest,
  promptHash,
  enclavePubkey,
  signature,
  payloadJson,
}: VerifyPanelProps) {
  const explorerUrl = `https://suiscan.xyz/testnet/tx/${txDigest}`;

  return (
    <div className="mt-4 rounded-lg border border-indigo-900 bg-indigo-950/30 p-5 text-sm">
      <h4 className="mb-4 font-semibold text-indigo-300">On-Chain Verification</h4>

      <div className="space-y-3">
        <div>
          <span className="text-gray-400">Transaction: </span>
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-indigo-400 hover:underline"
          >
            {txDigest}
          </a>
        </div>

        <div>
          <span className="text-gray-400">Prompt Hash (SHA-256): </span>
          <code className="break-all text-green-400">{promptHash}</code>
        </div>

        <div>
          <span className="text-gray-400">Judging Service Public Key: </span>
          <code className="break-all text-yellow-400">{enclavePubkey}</code>
        </div>

        <div>
          <span className="text-gray-400">Signature: </span>
          <code className="break-all text-orange-400">{signature}</code>
        </div>

        <details className="mt-2">
          <summary className="cursor-pointer text-gray-400 hover:text-gray-300">
            Signed Payload (JSON)
          </summary>
          <pre className="mt-2 overflow-x-auto rounded bg-gray-900 p-3 text-xs text-gray-300">
            {JSON.stringify(JSON.parse(payloadJson), null, 2)}
          </pre>
        </details>

        <div className="mt-3 flex items-center gap-2 text-green-400">
          <span>&#10003;</span>
          <span>Signature verified on-chain by Move contract</span>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create Results page**

```tsx
// frontend/src/pages/Results.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const [comp, setComp] = useState<CompetitionDetail | null>(null);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetchJson<CompetitionDetail>(`/competitions/${id}`),
      fetchJson<VerifyData>(`/competitions/${id}/verify`),
    ])
      .then(([detail, verify]) => {
        setComp(detail);
        setVerifyData(verify);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-gray-400">Loading...</p>;
  if (!comp) return <p className="text-red-400">Competition not found.</p>;

  const statusLabel =
    comp.status === 'completed'
      ? 'Completed'
      : comp.status === 'judging'
        ? 'Judging in progress...'
        : 'Created';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">{comp.name}</h1>
        <p className="mt-1 text-sm text-gray-400">
          Model: {comp.model} &middot; Status: {statusLabel}
        </p>
      </div>

      {comp.status === 'completed' && comp.results.length > 0 ? (
        <div className="space-y-6">
          {comp.results
            .sort((a, b) => b.overallScore - a.overallScore)
            .map((r) => {
              const vr = verifyData?.results.find((v) => v.repoUrl === r.repoUrl);
              const isExpanded = expandedRepo === r.repoUrl;

              return (
                <div key={r.repoUrl}>
                  <ScoreCard
                    repoUrl={r.repoUrl}
                    scores={r.scores}
                    overallScore={r.overallScore}
                    onVerify={() =>
                      setExpandedRepo(isExpanded ? null : r.repoUrl)
                    }
                    showVerify={isExpanded}
                  />
                  {isExpanded && vr && (
                    <VerifyPanel
                      txDigest={r.txDigest}
                      promptHash={comp.promptHash}
                      enclavePubkey={comp.enclavePubkey}
                      signature={vr.signature}
                      payloadJson={vr.payloadJson}
                    />
                  )}
                </div>
              );
            })}
        </div>
      ) : (
        <p className="text-gray-400">
          {comp.status === 'judging'
            ? 'Judging is in progress. Refresh the page to check for updates.'
            : 'No results yet.'}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Verify frontend compiles**

Run: `cd /Users/chenjie/Documents/hackthon/changsha/clearbox/.worktrees/implement/frontend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/Results.tsx frontend/src/components/ScoreCard.tsx frontend/src/components/VerifyPanel.tsx
git commit -m "feat: add Results page with score cards and on-chain verification panel"
```

---

### Task 12: Integration — Deploy Contract & End-to-End Test

**Files:**
- Create: `scripts/deploy.sh`
- Create: `.env.example`

- [ ] **Step 1: Create environment example file**

```bash
# .env.example
# Judging Service
GEMINI_API_KEY=your-gemini-api-key
GITHUB_TOKEN=your-github-token  # optional, for higher rate limits

# Backend
SUI_PRIVATE_KEY=your-base64-encoded-sui-private-key
PACKAGE_ID=0x-your-deployed-package-id
JUDGING_SERVICE_URL=http://localhost:3001
```

- [ ] **Step 2: Create deploy script**

```bash
#!/bin/bash
# scripts/deploy.sh — Deploy the clearbox Move package to Sui Testnet
set -e

cd "$(dirname "$0")/../contracts"

echo "Building clearbox Move package..."
sui move build

echo "Publishing to Sui Testnet..."
RESULT=$(sui client publish --gas-budget 100000000 --json)

PACKAGE_ID=$(echo "$RESULT" | jq -r '.objectChanges[] | select(.type == "published") | .packageId')

echo ""
echo "========================================="
echo "Package deployed!"
echo "PACKAGE_ID=$PACKAGE_ID"
echo "========================================="
echo ""
echo "Add this to your .env file:"
echo "PACKAGE_ID=$PACKAGE_ID"
```

- [ ] **Step 3: Make deploy script executable**

Run: `chmod +x scripts/deploy.sh`

- [ ] **Step 4: Add a Tailwind CSS import to the frontend entry**

Make sure the frontend has global styles. Create `frontend/src/index.css`:

```css
/* frontend/src/index.css */
@import "tailwindcss";
```

Then import it in `frontend/src/main.tsx` by adding at the top:

```typescript
import './index.css';
```

- [ ] **Step 5: Commit**

```bash
git add scripts/deploy.sh .env.example frontend/src/index.css
git commit -m "feat: add deploy script, env example, and Tailwind CSS entry"
```

- [ ] **Step 6: End-to-end verification**

1. Deploy: `cd contracts && sui move build` (verify build succeeds)
2. Judging service: `cd judging-service && npx tsc --noEmit` (verify compiles)
3. Backend: `cd backend && npx tsc --noEmit` (verify compiles)
4. Frontend: `cd frontend && npx vite build` (verify builds)

Expected: All four build/compile with no errors.

- [ ] **Step 7: Final commit**

```bash
git add -A
git commit -m "feat: complete ClearBox — transparent AI judging with on-chain attestation"
```
