# ClearBox Two-View Redesign

## Problem

ClearBox currently has a single unified view with no user identity, wallet connection, or role differentiation. All users see the same pages. The app needs two distinct views — one for competition organizers (who create and manage competitions) and one for participants (who browse results and verify on-chain integrity). Organizers should connect their Sui wallet and sign transactions directly, and provide their own AI API key per judging session.

## Solution

Split the frontend into two role-based views with URL-based routing, add Sui wallet integration for organizers using `@mysten/dapp-kit`, and modify the backend/judging service to accept per-request API keys instead of server-side environment variables.

## Routing & Page Structure

```
/                              → Landing page (role selection)
/organizer/                    → Organizer dashboard (wallet required)
/organizer/create              → Create competition (name, criteria, model)
/organizer/competition/:id     → Manage competition (add repos, API key, judge, results)
/participant/                  → Competition directory (public)
/participant/competition/:id   → Competition results + verification (public)
```

### Navigation

- Landing page presents two cards: "I'm an Organizer" and "I'm a Participant"
- Nav bar displays the current role with a link to switch roles
- Organizer nav: ClearBox logo | My Competitions | Create | [wallet button] | Switch to Participant
- Participant nav: ClearBox logo | Browse Competitions | Switch to Organizer

### Wallet Gating

- All `/organizer/*` routes are wrapped in a `WalletGuard` component
- If the wallet is not connected, a "Connect Wallet" prompt is shown instead of page content
- Uses `@mysten/dapp-kit` with `WalletProvider` and `ConnectButton`
- Participant routes require no wallet

## Organizer View

### Dashboard (`/organizer/`)

Lists competitions created by the connected wallet address. The frontend fetches all competitions from `GET /api/competitions` and filters client-side by matching the `creator` field against the connected wallet address. Each entry shows:
- Competition name
- Model used
- Number of repos
- Status badge (created / judging / completed)
- Link to manage/view the competition

### Create Competition (`/organizer/create`)

Form with three fields:
- **Competition name** — text input
- **Judging criteria prompt** — textarea describing how projects should be scored
- **Model selector** — dropdown with two options: `gemini-3-flash-preview` and `gemini-3.1-pro-preview`

On submit, the frontend first fetches the judging service's enclave public key via `GET /api/enclave-pubkey` (a new backend endpoint that proxies the judging service's `GET /public-key`). The frontend then builds a `create_competition` Move transaction with all required arguments (name, prompt hash, model, enclave pubkey) and the organizer signs it with their wallet. The on-chain Competition object's `creator` field matches the organizer's wallet address. After signing, the frontend registers the competition in the backend store and redirects to `/organizer/competition/:id`.

### Manage Competition (`/organizer/competition/:id`)

A single page with a step indicator that adapts to the competition's status:

**Step 1 — Created (complete):** Shows competition metadata (name, criteria, model).

**Step 2 — Add Repositories:**
- List of added repo URLs with remove buttons
- Input field + "Add" button to add new GitHub repo URLs
- Repos are stored in the backend's in-memory store (not on-chain)
- Organizer can add/remove repos until judging is triggered

**Step 3 — Start Judging:**
- **Gemini API Key** — password input field. Displayed note: "Your API key is used once and never stored."
- **Start Judging** button — triggers the judging workflow:
  1. Frontend signs `update_status` transaction (status → 1/judging) with organizer's wallet
  2. Frontend calls `POST /api/competitions/:id/judge` with `{ apiKey, model }`. This endpoint is **synchronous and blocking** — it waits for the judging service to score all repos and for all `submit_result` on-chain transactions to complete before returning. The frontend should show a loading/progress indicator during this time, as it may take 30+ seconds for multiple repos.
  3. Backend forwards request to judging service
  4. Judging service uses the provided API key to call Gemini
  5. Backend receives signed results, calls `submit_result` on-chain (server-signed, since the judging service's ephemeral Ed25519 key is required for signature verification in the Move contract)
  6. Backend returns results + tx digests to the frontend
  7. Frontend signs `update_status` transaction (status → 2/completed)

**Post-judging:** The page shows score cards sorted by overall score (descending). Each card displays the repo name, overall score, per-criterion scores, and a "Verify on Chain" button that expands the verification panel.

## Participant View

### Competition Directory (`/participant/`)

Lists all competitions. Each entry shows:
- Competition name
- Organizer wallet address (truncated, e.g., `0x1a2b...3c4d`)
- Model used
- Status badge
- Number of submissions
- Link to view results (for completed competitions)

No search or filtering — the list is displayed as-is.

### Competition Results (`/participant/competition/:id`)

Top section shows competition metadata: name, organizer address, model, status.

If completed, displays score cards sorted by overall score (descending). Each score card shows:
- Repository name (linked to GitHub)
- Overall score out of 100
- Per-criterion scores with comments
- "Verify on Chain" button

### Verification Panel (expanded from score card)

- Transaction digest with clickable link to Suiscan explorer
- Prompt hash (SHA-256) — participants can independently hash the published criteria to verify
- Enclave public key (Ed25519 hex)
- Signature (hex)
- Expandable signed payload JSON showing the exact data that was signed
- Green checkmark indicating on-chain signature verification passed

## Frontend Technical Changes

### New Dependencies

- `@mysten/dapp-kit` — wallet connection, transaction signing, React hooks
- `@mysten/sui` — transaction building (already used by backend, now also in frontend)
- `@tanstack/react-query` — required peer dependency of dapp-kit

### Provider Stack

```
QueryClientProvider → SuiClientProvider (testnet) → WalletProvider → Router
```

### Component Architecture

| Component | Purpose |
|-----------|---------|
| `LandingPage` | Role selection — two cards linking to `/organizer/` and `/participant/` |
| `OrganizerLayout` | Wrapper with wallet guard + organizer nav bar |
| `ParticipantLayout` | Wrapper with participant nav bar (no wallet) |
| `OrganizerDashboard` | Lists competitions created by the connected wallet |
| `CreateCompetition` | Form with name, criteria, model. Signs `create_competition` tx client-side |
| `ManageCompetition` | Multi-step page: add repos → enter API key → judge → view results |
| `CompetitionDirectory` | Participant browsing — all competitions with organizer info |
| `CompetitionResults` | Participant view of results + verification |
| `WalletGuard` | Wraps organizer routes, shows connect prompt if no wallet |

### Reused Components

- `ScoreCard` — minor updates to work in both organizer and participant views
- `VerifyPanel` — no changes needed
- `RepoInput` — refactored for the manage competition page
- `CompetitionCard` — updated to show organizer address in participant view

### Removed

- `Home.tsx` — replaced by `LandingPage`, `OrganizerDashboard`, and `CompetitionDirectory`
- `Create.tsx` — replaced by `CreateCompetition` (simplified) and repo management in `ManageCompetition`
- `Results.tsx` — replaced by `CompetitionResults` and post-judging view in `ManageCompetition`

## Backend Changes

### Modified Endpoints

| Method | Endpoint | Change |
|--------|----------|--------|
| `POST` | `/api/competitions/:id/judge` | Now accepts `apiKey` and `model` in request body. Forwards both to judging service. Never stores the API key. |
| `GET` | `/api/competitions` | Still lists competitions from in-memory store. |
| `GET` | `/api/competitions/:id` | Still returns competition detail. |
| `GET` | `/api/competitions/:id/verify` | Still returns verification data. |

### New Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/competitions` | Register a competition in the backend store after on-chain creation. Accepts `{ suiObjectId, name, prompt, model, enclavePubkey, creator }` where `creator` is the organizer's wallet address. Does not create anything on-chain. The `creator` field is included in `GET /api/competitions` responses so the organizer dashboard can filter client-side. |
| `GET` | `/api/enclave-pubkey` | Proxies the judging service's `GET /public-key`. Returns the enclave public key for use in `create_competition` transactions. |
| `POST` | `/api/competitions/:id/repos` | Add a repo URL to a competition. Request body: `{ repoUrl }`. Stored in-memory. |
| `DELETE` | `/api/competitions/:id/repos` | Remove a repo URL from a competition. Request body: `{ repoUrl }`. |

### Removed Responsibilities

- On-chain competition creation moves to client-side wallet signing. The `POST /api/competitions` endpoint is repurposed as a registration-only endpoint (see New Endpoints).
- `updateStatusOnChain()` — status updates move to client-side wallet signing
- `createCompetitionOnChain()` — moves to frontend

### Kept Server-Side

- `submitResultOnChain()` — must stay on the backend because the Move contract verifies the Ed25519 signature from the judging service's ephemeral keypair against the `enclave_pubkey` stored in the Competition object. This is not the organizer's wallet signature.

### Competition Registration Flow

After the organizer creates a competition on-chain via their wallet, the frontend calls `POST /api/competitions` to register it in the backend's in-memory store (passing the on-chain object ID, name, prompt, model, and enclave public key). This endpoint does not create anything on-chain — it only syncs the backend's store so it can track repos and results for this competition.

## Judging Service Changes

### `POST /judge` Request Body

Now includes `apiKey`:

```json
{
  "prompt": "Judging criteria...",
  "model": "gemini-3-flash-preview",
  "repos": ["https://github.com/owner/repo"],
  "competitionId": "0x...",
  "apiKey": "user-provided-gemini-key"
}
```

### Code Changes

- `gemini.ts`: Accept `apiKey` as a function parameter instead of reading `process.env.GEMINI_API_KEY`
- `index.ts`: Extract `apiKey` from request body and pass to `judgeWithGemini()`
- `GEMINI_API_KEY` is no longer required in `.env`

### Model Options

- `gemini-3-flash-preview`
- `gemini-3.1-pro-preview`

## Smart Contract

No changes to the Move contract. The existing functions support this design:
- `create_competition` — called from organizer's wallet (client-side)
- `submit_result` — called from backend with judging service signature
- `update_status` — called from organizer's wallet (client-side), enforces `creator` check

## Data Flow

### Competition Creation
```
Organizer browser
  → builds create_competition tx
  → signs with Sui wallet
  → tx submitted to Sui testnet
  → frontend receives Competition object ID
  → POST /api/competitions (registers in backend store with object ID, name, prompt, model)
```

### Judging
```
Organizer browser
  → signs update_status(1) tx (judging)
  → POST /api/competitions/:id/judge { apiKey, model }
  → Backend forwards to judging service POST /judge { prompt, model, repos, competitionId, apiKey }
  → Judging service calls Gemini with provided apiKey
  → Signs results with ephemeral Ed25519 key
  → Backend receives signed results
  → Backend calls submit_result on-chain for each repo
  → Returns results + tx digests to frontend
  → Organizer signs update_status(2) tx (completed)
```

## Styling

Maintains the existing dark theme:
- Background: gray-950
- Cards/panels: gray-900/gray-800 borders
- Primary accent: indigo-600
- Status badges: yellow (created), blue (judging), green (completed)
- Verification accents: green-400, orange-400, yellow-400
- Tailwind CSS v4 with existing configuration
