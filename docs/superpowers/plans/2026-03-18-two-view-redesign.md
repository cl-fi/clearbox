# Two-View Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split ClearBox into two role-based views (Organizer with wallet signing, Participant public read-only) with per-request API keys and updated model options.

**Architecture:** Frontend-heavy refactor using `@mysten/dapp-kit` for client-side Sui wallet signing. Backend becomes a thin orchestration layer for judging and result submission. Judging service accepts API keys per request.

**Tech Stack:** React 19 + Vite + Tailwind CSS v4, `@mysten/dapp-kit`, `@mysten/sui`, Express 5, Sui Move (no contract changes)

**Spec:** `docs/superpowers/specs/2026-03-18-two-view-redesign-design.md`

---

### Task 1: Judging Service — Accept API Key Per Request

**Files:**
- Modify: `judging-service/src/gemini.ts`
- Modify: `judging-service/src/index.ts`

- [ ] **Step 1: Update `gemini.ts` to accept `apiKey` as parameter**

Replace the env-var reading in `judgeWithGemini` with a function parameter:

```typescript
// judging-service/src/gemini.ts
export async function judgeWithGemini(
  prompt: string,
  readmeContent: string,
  model: string,
  apiKey: string,  // NEW: passed in per request
): Promise<JudgingResult> {
  if (!apiKey) {
    throw new Error('Gemini API key is required');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  // ... rest unchanged
```

Remove the `process.env.GEMINI_API_KEY` lines (lines 19-22 of current file).

- [ ] **Step 2: Update `index.ts` to extract `apiKey` from request body**

Update the `JudgeRequest` interface and pass `apiKey` through:

```typescript
// judging-service/src/index.ts
interface JudgeRequest {
  prompt: string;
  model: string;
  repos: string[];
  competitionId: string;
  apiKey: string;  // NEW
}

// In the /judge handler, line 32:
const { prompt, model, repos, competitionId, apiKey } = req.body as JudgeRequest;

// Line 43 — pass apiKey to judgeWithGemini:
const judgingResult = await judgeWithGemini(prompt, readme, model, apiKey);
```

- [ ] **Step 3: Verify judging service starts without GEMINI_API_KEY in env**

Run: `cd judging-service && npx tsx src/index.ts`
Expected: Server starts on port 3001 without errors (no env var check at startup).

- [ ] **Step 4: Commit**

```bash
git add judging-service/src/gemini.ts judging-service/src/index.ts
git commit -m "feat(judging): accept API key per request instead of env var"
```

---

### Task 2: Backend — New Endpoints and Modified Judge

**Files:**
- Modify: `backend/src/index.ts`
- Modify: `backend/src/store.ts`

- [ ] **Step 1: Add `creator` field to `CompetitionData` in store.ts**

The `CompetitionData` interface already has all needed fields. Add the `creator` field:

```typescript
// backend/src/store.ts — add to CompetitionData interface after `enclavePubkey`:
  creator: string;
```

- [ ] **Step 2: Add `GET /api/enclave-pubkey` endpoint**

Proxies the judging service's public key to the frontend:

```typescript
// backend/src/index.ts — add after the init() function
app.get('/api/enclave-pubkey', async (_req, res) => {
  try {
    const pubkeyRes = await fetch(`${JUDGING_SERVICE_URL}/public-key`);
    const data = (await pubkeyRes.json()) as { publicKey: string };
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Could not reach judging service' });
  }
});
```

- [ ] **Step 3: Rewrite `POST /api/competitions` as registration-only**

Replace the current handler (lines 44-68) that creates competitions on-chain. The new version only registers in the in-memory store:

```typescript
app.post('/api/competitions', async (req, res) => {
  try {
    const { suiObjectId, name, prompt, model, enclavePubkey, creator } = req.body as {
      suiObjectId: string;
      name: string;
      prompt: string;
      model: string;
      enclavePubkey: string;
      creator: string;
    };

    const { createHash } = await import('node:crypto');
    const promptHash = createHash('sha256').update(prompt).digest('hex');

    setCompetition(suiObjectId, {
      suiObjectId, name, prompt, promptHash, model, repos: [],
      status: 'created', enclavePubkey, creator, results: [], txDigests: [],
    });

    res.json({ id: suiObjectId, name, status: 'created' });
  } catch (err) {
    console.error('Register competition error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});
```

- [ ] **Step 4: Add `GET /api/competitions` response with `creator` field**

Update the list endpoint (line 70-75) to include `creator`:

```typescript
app.get('/api/competitions', (_req, res) => {
  const all = listCompetitions().map((c) => ({
    id: c.suiObjectId, name: c.name, model: c.model, status: c.status,
    repoCount: c.repos.length, creator: c.creator,
  }));
  res.json(all);
});
```

- [ ] **Step 5: Add repo management endpoints**

```typescript
// POST /api/competitions/:id/repos — add a repo
app.post('/api/competitions/:id/repos', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  const { repoUrl } = req.body as { repoUrl: string };
  if (!repoUrl) { res.status(400).json({ error: 'repoUrl is required' }); return; }
  const repos = [...comp.repos, repoUrl];
  updateCompetition(comp.suiObjectId, { repos });
  res.json({ repos });
});

// DELETE /api/competitions/:id/repos — remove a repo
app.delete('/api/competitions/:id/repos', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  const { repoUrl } = req.body as { repoUrl: string };
  const repos = comp.repos.filter((r) => r !== repoUrl);
  updateCompetition(comp.suiObjectId, { repos });
  res.json({ repos });
});
```

- [ ] **Step 6: Modify `POST /api/competitions/:id/judge` to accept `apiKey` and `model`**

Update the judge handler (lines 83-135). Remove the `updateStatusOnChain` calls (frontend handles status now). Accept `apiKey` and `model` from request body:

```typescript
app.post('/api/competitions/:id/judge', async (req, res) => {
  try {
    const comp = getCompetition(req.params.id);
    if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }

    const { apiKey, model } = req.body as { apiKey: string; model: string };
    if (!apiKey) { res.status(400).json({ error: 'apiKey is required' }); return; }

    updateCompetition(comp.suiObjectId, { status: 'judging' });

    const judgeRes = await fetch(`${JUDGING_SERVICE_URL}/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: comp.prompt, model: model || comp.model, repos: comp.repos,
        competitionId: comp.suiObjectId, apiKey,
      }),
    });

    if (!judgeRes.ok) throw new Error(`Judging service error: ${judgeRes.status}`);

    const judgeData = (await judgeRes.json()) as {
      results: {
        payload: { repoUrl: string; scores: { criterion: string; score: number; comment: string }[]; overallScore: number };
        payloadJson: string; signature: string;
      }[];
    };

    const submissions: SubmissionData[] = [];
    const txDigests: string[] = [];

    for (const r of judgeData.results) {
      const { txDigest, submissionId } = await submitResultOnChain(
        comp.suiObjectId, r.payload.repoUrl,
        r.payload.scores.map((s) => s.criterion),
        r.payload.scores.map((s) => s.score),
        r.payload.scores.map((s) => s.comment),
        r.payload.overallScore, r.payloadJson, r.signature,
      );
      submissions.push({
        repoUrl: r.payload.repoUrl, scores: r.payload.scores, overallScore: r.payload.overallScore,
        signature: r.signature, payloadJson: r.payloadJson, txDigest, suiObjectId: submissionId,
      });
      txDigests.push(txDigest);
    }

    updateCompetition(comp.suiObjectId, { status: 'completed', results: submissions, txDigests });
    res.json({ status: 'completed', results: submissions });
  } catch (err) {
    console.error('Judge error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});
```

- [ ] **Step 7: Remove unused imports**

Remove `createCompetitionOnChain` and `updateStatusOnChain` from the import at line 3-15 (they are no longer called by the backend). Keep `initSui` and `submitResultOnChain`.

- [ ] **Step 8: Verify backend compiles**

Run: `cd backend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 9: Commit**

```bash
git add backend/src/index.ts backend/src/store.ts
git commit -m "feat(backend): registration-only competitions, repo management, per-request API key"
```

---

### Task 3: Frontend — Install Dependencies and Set Up Providers

**Files:**
- Modify: `frontend/package.json`
- Modify: `frontend/src/main.tsx`
- Create: `frontend/src/providers.tsx`

- [ ] **Step 1: Install dapp-kit and dependencies**

```bash
cd frontend && pnpm add @mysten/dapp-kit @mysten/sui @tanstack/react-query
```

- [ ] **Step 2: Create `providers.tsx` with dapp-kit provider stack**

```typescript
// frontend/src/providers.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SuiClientProvider, WalletProvider } from '@mysten/dapp-kit';
import { getFullnodeUrl } from '@mysten/sui/client';
import '@mysten/dapp-kit/dist/index.css';

const queryClient = new QueryClient();
const networks = { testnet: { url: getFullnodeUrl('testnet') } };

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SuiClientProvider networks={networks} defaultNetwork="testnet">
        <WalletProvider autoConnect>
          {children}
        </WalletProvider>
      </SuiClientProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 3: Update `main.tsx` to wrap App in Providers**

```typescript
// frontend/src/main.tsx
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import Providers from './providers.js';
import App from './App.js';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Providers>
  </StrictMode>,
);
```

- [ ] **Step 4: Verify it compiles and runs**

Run: `cd frontend && npx tsc --noEmit && npx vite --host 2>&1 | head -5`
Expected: No type errors, Vite dev server starts.

- [ ] **Step 5: Commit**

```bash
git add frontend/package.json frontend/pnpm-lock.yaml frontend/src/providers.tsx frontend/src/main.tsx
git commit -m "feat(frontend): add dapp-kit providers and Sui wallet support"
```

---

### Task 4: Frontend — Update API Types

**Files:**
- Modify: `frontend/src/api.ts`

- [ ] **Step 1: Add `creator` to `CompetitionSummary` and add new API functions**

```typescript
// frontend/src/api.ts — update CompetitionSummary to include creator:
export interface CompetitionSummary {
  id: string;
  name: string;
  model: string;
  status: string;
  repoCount: number;
  creator: string;
}

// Also add `creator` to CompetitionDetail (add after `enclavePubkey: string;`):
//   creator: string;

// Add these new functions at the end of the file:

export async function fetchEnclavePubkey(): Promise<string> {
  const data = await fetchJson<{ publicKey: string }>('/enclave-pubkey');
  return data.publicKey;
}

export async function registerCompetition(data: {
  suiObjectId: string; name: string; prompt: string; model: string;
  enclavePubkey: string; creator: string;
}): Promise<{ id: string }> {
  return fetchJson('/competitions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function addRepo(competitionId: string, repoUrl: string): Promise<{ repos: string[] }> {
  return fetchJson(`/competitions/${competitionId}/repos`, {
    method: 'POST',
    body: JSON.stringify({ repoUrl }),
  });
}

export async function removeRepo(competitionId: string, repoUrl: string): Promise<{ repos: string[] }> {
  return fetchJson(`/competitions/${competitionId}/repos`, {
    method: 'DELETE',
    body: JSON.stringify({ repoUrl }),
  });
}

export async function triggerJudging(
  competitionId: string, apiKey: string, model: string,
): Promise<{ status: string; results: CompetitionDetail['results'] }> {
  return fetchJson(`/competitions/${competitionId}/judge`, {
    method: 'POST',
    body: JSON.stringify({ apiKey, model }),
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/api.ts
git commit -m "feat(frontend): add API functions for registration, repos, and judging"
```

---

### Task 5: Frontend — Landing Page and Routing

**Files:**
- Create: `frontend/src/pages/LandingPage.tsx`
- Create: `frontend/src/layouts/OrganizerLayout.tsx`
- Create: `frontend/src/layouts/ParticipantLayout.tsx`
- Create: `frontend/src/components/WalletGuard.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `WalletGuard.tsx`**

```typescript
// frontend/src/components/WalletGuard.tsx
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

export default function WalletGuard({ children }: { children: React.ReactNode }) {
  const account = useCurrentAccount();

  if (!account) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <h2 className="mb-4 text-xl font-semibold text-gray-100">Connect Your Wallet</h2>
        <p className="mb-6 text-sm text-gray-400">
          You need to connect a Sui wallet to access the organizer view.
        </p>
        <ConnectButton />
      </div>
    );
  }

  return <>{children}</>;
}
```

- [ ] **Step 2: Create `LandingPage.tsx`**

```typescript
// frontend/src/pages/LandingPage.tsx
import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div>
      <div className="py-12 text-center">
        <h1 className="text-3xl font-bold text-gray-100">Transparent AI Judging</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-gray-400">
          On-chain attestation for hackathon competitions. Cryptographically verified, no trust required.
        </p>
      </div>
      <div className="mx-auto flex max-w-xl gap-6">
        <Link
          to="/organizer"
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 p-7 transition hover:border-indigo-500"
        >
          <div className="mb-3 text-2xl">&#x2B21;</div>
          <h2 className="text-lg font-semibold text-gray-100">I'm an Organizer</h2>
          <p className="mt-2 text-sm text-gray-400">
            Create competitions, set judging criteria, and submit repos for AI-powered scoring with on-chain verification.
          </p>
          <p className="mt-4 text-xs text-indigo-400">Requires wallet connection &rarr;</p>
        </Link>
        <Link
          to="/participant"
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 p-7 transition hover:border-green-500"
        >
          <div className="mb-3 text-2xl">&#x1F441;</div>
          <h2 className="text-lg font-semibold text-gray-100">I'm a Participant</h2>
          <p className="mt-2 text-sm text-gray-400">
            Browse competitions, view scores, and verify that judging was fair and transparent — all on-chain.
          </p>
          <p className="mt-4 text-xs text-green-400">No wallet needed &rarr;</p>
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create `OrganizerLayout.tsx`**

```typescript
// frontend/src/layouts/OrganizerLayout.tsx
import { Link, Outlet } from 'react-router-dom';
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';
import WalletGuard from '../components/WalletGuard.js';

export default function OrganizerLayout() {
  const account = useCurrentAccount();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-lg font-bold text-indigo-400">ClearBox</Link>
            <Link to="/organizer" className="text-sm text-gray-300 hover:text-white">My Competitions</Link>
            <Link to="/organizer/create" className="text-sm text-gray-300 hover:text-white">Create</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/participant" className="text-xs text-gray-500 hover:text-gray-300">
              Switch to Participant &rarr;
            </Link>
            <ConnectButton />
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <WalletGuard>
          <Outlet />
        </WalletGuard>
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Create `ParticipantLayout.tsx`**

```typescript
// frontend/src/layouts/ParticipantLayout.tsx
import { Link, Outlet } from 'react-router-dom';

export default function ParticipantLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-lg font-bold text-indigo-400">ClearBox</Link>
            <Link to="/participant" className="text-sm text-gray-300 hover:text-white">Browse Competitions</Link>
          </div>
          <Link to="/organizer" className="text-xs text-gray-500 hover:text-gray-300">
            Switch to Organizer &rarr;
          </Link>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Rewrite `App.tsx` with new routing structure**

```typescript
// frontend/src/App.tsx
import { Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage.js';
import OrganizerLayout from './layouts/OrganizerLayout.js';
import ParticipantLayout from './layouts/ParticipantLayout.js';
import OrganizerDashboard from './pages/OrganizerDashboard.js';
import CreateCompetition from './pages/CreateCompetition.js';
import ManageCompetition from './pages/ManageCompetition.js';
import CompetitionDirectory from './pages/CompetitionDirectory.js';
import CompetitionResults from './pages/CompetitionResults.js';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/organizer" element={<OrganizerLayout />}>
        <Route index element={<OrganizerDashboard />} />
        <Route path="create" element={<CreateCompetition />} />
        <Route path="competition/:id" element={<ManageCompetition />} />
      </Route>
      <Route path="/participant" element={<ParticipantLayout />}>
        <Route index element={<CompetitionDirectory />} />
        <Route path="competition/:id" element={<CompetitionResults />} />
      </Route>
    </Routes>
  );
}
```

- [ ] **Step 6: Create placeholder pages so App compiles**

Create minimal placeholder files for pages not yet implemented. Each exports a default component with a placeholder heading:

```typescript
// frontend/src/pages/OrganizerDashboard.tsx
export default function OrganizerDashboard() {
  return <h1 className="text-2xl font-bold">My Competitions</h1>;
}
```

```typescript
// frontend/src/pages/CreateCompetition.tsx
export default function CreateCompetition() {
  return <h1 className="text-2xl font-bold">Create Competition</h1>;
}
```

```typescript
// frontend/src/pages/ManageCompetition.tsx
export default function ManageCompetition() {
  return <h1 className="text-2xl font-bold">Manage Competition</h1>;
}
```

```typescript
// frontend/src/pages/CompetitionDirectory.tsx
export default function CompetitionDirectory() {
  return <h1 className="text-2xl font-bold">All Competitions</h1>;
}
```

```typescript
// frontend/src/pages/CompetitionResults.tsx
export default function CompetitionResults() {
  return <h1 className="text-2xl font-bold">Competition Results</h1>;
}
```

- [ ] **Step 7: Verify frontend compiles and routing works**

Run: `cd frontend && npx tsc --noEmit`
Expected: No type errors. Dev server shows landing page at `/`, organizer layout at `/organizer`, participant layout at `/participant`.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/App.tsx frontend/src/pages/LandingPage.tsx frontend/src/layouts/ frontend/src/components/WalletGuard.tsx frontend/src/pages/OrganizerDashboard.tsx frontend/src/pages/CreateCompetition.tsx frontend/src/pages/ManageCompetition.tsx frontend/src/pages/CompetitionDirectory.tsx frontend/src/pages/CompetitionResults.tsx
git commit -m "feat(frontend): landing page, role-based routing, layout components"
```

---

### Task 6: Frontend — Participant View

**Files:**
- Modify: `frontend/src/pages/CompetitionDirectory.tsx`
- Modify: `frontend/src/pages/CompetitionResults.tsx`
- Modify: `frontend/src/components/CompetitionCard.tsx`

- [ ] **Step 1: Update `CompetitionCard.tsx` to accept and show creator + route prefix**

```typescript
// frontend/src/components/CompetitionCard.tsx
import { Link } from 'react-router-dom';
import type { CompetitionSummary } from '../api.js';

const statusColors: Record<string, string> = {
  created: 'bg-yellow-900 text-yellow-200',
  judging: 'bg-blue-900 text-blue-200',
  completed: 'bg-green-900 text-green-200',
};

interface CompetitionCardProps {
  comp: CompetitionSummary;
  linkPrefix: string; // "/organizer/competition" or "/participant/competition"
  showCreator?: boolean;
}

export default function CompetitionCard({ comp, linkPrefix, showCreator }: CompetitionCardProps) {
  const truncatedCreator = comp.creator
    ? `${comp.creator.slice(0, 6)}...${comp.creator.slice(-4)}`
    : '';

  return (
    <Link
      to={`${linkPrefix}/${comp.id}`}
      className="block rounded-lg border border-gray-800 p-5 transition hover:border-gray-600"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{comp.name}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[comp.status] ?? 'bg-gray-800 text-gray-300'}`}>
          {comp.status}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-400">
        {showCreator && truncatedCreator && (
          <>by <span className="text-indigo-400">{truncatedCreator}</span> &middot; </>
        )}
        {comp.model} &middot; {comp.repoCount} submissions
      </p>
    </Link>
  );
}
```

- [ ] **Step 2: Implement `CompetitionDirectory.tsx`**

```typescript
// frontend/src/pages/CompetitionDirectory.tsx
import { useEffect, useState } from 'react';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function CompetitionDirectory() {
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
      <h1 className="mb-6 text-2xl font-bold">All Competitions</h1>
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : competitions.length === 0 ? (
        <p className="text-gray-400">No competitions yet.</p>
      ) : (
        <div className="space-y-4">
          {competitions.map((c) => (
            <CompetitionCard key={c.id} comp={c} linkPrefix="/participant/competition" showCreator />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Implement `CompetitionResults.tsx`**

This is a refactor of the existing `Results.tsx`, scoped under the participant route:

```typescript
// frontend/src/pages/CompetitionResults.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';

export default function CompetitionResults() {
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
      .then(([detail, verify]) => { setComp(detail); setVerifyData(verify); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-gray-400">Loading...</p>;
  if (!comp) return <p className="text-red-400">Competition not found.</p>;

  const statusLabel = comp.status === 'completed' ? 'Completed'
    : comp.status === 'judging' ? 'Judging in progress...' : 'Created';
  const truncatedCreator = comp.creator
    ? `${comp.creator.slice(0, 6)}...${comp.creator.slice(-4)}`
    : '';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">{comp.name}</h1>
        <p className="mt-1 text-sm text-gray-400">
          Organizer: <span className="text-indigo-400">{truncatedCreator}</span> &middot; Model: {comp.model} &middot; Status: {statusLabel}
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
                  <ScoreCard repoUrl={r.repoUrl} scores={r.scores} overallScore={r.overallScore}
                    onVerify={() => setExpandedRepo(isExpanded ? null : r.repoUrl)} showVerify={isExpanded} />
                  {isExpanded && vr && (
                    <VerifyPanel txDigest={r.txDigest} promptHash={comp.promptHash}
                      enclavePubkey={comp.enclavePubkey} signature={vr.signature} payloadJson={vr.payloadJson} />
                  )}
                </div>
              );
            })}
        </div>
      ) : (
        <p className="text-gray-400">
          {comp.status === 'judging' ? 'Judging is in progress. Refresh the page to check for updates.' : 'No results yet.'}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Verify participant routes work**

Run: `cd frontend && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/CompetitionDirectory.tsx frontend/src/pages/CompetitionResults.tsx frontend/src/components/CompetitionCard.tsx
git commit -m "feat(frontend): participant view — competition directory and results"
```

---

### Task 7: Frontend — Organizer Dashboard

**Files:**
- Modify: `frontend/src/pages/OrganizerDashboard.tsx`

- [ ] **Step 1: Implement `OrganizerDashboard.tsx`**

```typescript
// frontend/src/pages/OrganizerDashboard.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function OrganizerDashboard() {
  const account = useCurrentAccount();
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then((all) => {
        const mine = all.filter((c) => c.creator === account?.address);
        setCompetitions(mine);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [account?.address]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Competitions</h1>
        <Link
          to="/organizer/create"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
        >
          + New Competition
        </Link>
      </div>
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : competitions.length === 0 ? (
        <p className="text-gray-400">No competitions yet. Create one to get started.</p>
      ) : (
        <div className="space-y-4">
          {competitions.map((c) => (
            <CompetitionCard key={c.id} comp={c} linkPrefix="/organizer/competition" />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/OrganizerDashboard.tsx
git commit -m "feat(frontend): organizer dashboard with wallet-filtered competitions"
```

---

### Task 8: Frontend — Create Competition with Client-Side Signing

**Files:**
- Modify: `frontend/src/pages/CreateCompetition.tsx`

- [ ] **Step 1: Implement `CreateCompetition.tsx` with wallet transaction signing**

```typescript
// frontend/src/pages/CreateCompetition.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchEnclavePubkey, registerCompetition } from '../api.js';
import { PACKAGE_ID } from '../config.js';

export default function CreateCompetition() {
  const navigate = useNavigate();
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('gemini-3-flash-preview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setLoading(true);
    setError('');

    try {
      // 1. Fetch enclave public key
      const enclavePubkey = await fetchEnclavePubkey();

      // 2. Hash the prompt (SHA-256)
      const promptBytes = new TextEncoder().encode(prompt);
      const hashBuffer = await crypto.subtle.digest('SHA-256', promptBytes);
      const promptHash = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0')).join('');

      // 3. Build the transaction
      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::clearbox::create_competition`,
        arguments: [
          tx.pure.string(name),
          tx.pure.vector('u8', Array.from(new Uint8Array(hashBuffer))),
          tx.pure.string(model),
          tx.pure.vector('u8', Array.from(
            new Uint8Array(enclavePubkey.match(/.{1,2}/g)!.map((b) => parseInt(b, 16)))
          )),
        ],
      });

      // 4. Sign and execute with wallet
      const result = await signAndExecute(
        { transaction: tx },
        { onSuccess: async (result) => {
            await suiClient.waitForTransaction({ digest: result.digest });
          },
        },
      );

      // 5. Find the created shared object
      const txDetails = await suiClient.getTransactionBlock({
        digest: result.digest,
        options: { showEffects: true },
      });
      const created = txDetails.effects?.created;
      const competitionObj = created?.find(
        (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
      );
      if (!competitionObj) throw new Error('Competition object not found in transaction');
      const suiObjectId = competitionObj.reference.objectId;

      // 6. Register in backend
      await registerCompetition({
        suiObjectId, name, prompt, model, enclavePubkey, creator: account.address,
      });

      navigate(`/organizer/competition/${suiObjectId}`);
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
          <label className="block text-sm font-medium text-gray-300">Competition Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Changsha Hackathon 2026" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300">Judging Criteria Prompt</label>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} required rows={6}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Score each project on: Innovation (0-100), Technical Complexity (0-100), Presentation Quality (0-100)" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300">AI Model</label>
          <select value={model} onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none">
            <option value="gemini-3-flash-preview">Gemini 3 Flash Preview</option>
            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
          </select>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50">
          {loading ? 'Creating on chain...' : 'Create Competition (signs transaction)'}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Create shared `config.ts` and add `VITE_PACKAGE_ID` to frontend env**

Create `frontend/src/config.ts` to avoid duplicating the package ID:

```typescript
// frontend/src/config.ts
export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID || '0x88b752c2bd023209d553656558d883a09d762cd0862a83ac30fbb929428bf16d';
```

Import this in `CreateCompetition.tsx` and `ManageCompetition.tsx` instead of repeating the line:
```typescript
import { PACKAGE_ID } from '../config.js';
```

Create the env file:

```bash
echo 'VITE_PACKAGE_ID=0x88b752c2bd023209d553656558d883a09d762cd0862a83ac30fbb929428bf16d' >> frontend/.env
```

- [ ] **Step 3: Verify it compiles**

Run: `cd frontend && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/CreateCompetition.tsx frontend/.env
git commit -m "feat(frontend): create competition with client-side wallet signing"
```

---

### Task 9: Frontend — Manage Competition (Repos + Judging)

**Files:**
- Modify: `frontend/src/pages/ManageCompetition.tsx`

- [ ] **Step 1: Implement `ManageCompetition.tsx`**

This is the most complex component — it handles the multi-step workflow:

```typescript
// frontend/src/pages/ManageCompetition.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchJson, addRepo, removeRepo, triggerJudging } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';
import { PACKAGE_ID } from '../config.js';

export default function ManageCompetition() {
  const { id } = useParams<{ id: string }>();
  const suiClient = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [comp, setComp] = useState<CompetitionDetail | null>(null);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [newRepo, setNewRepo] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [judging, setJudging] = useState(false);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetchJson<CompetitionDetail>(`/competitions/${id}`),
      fetchJson<VerifyData>(`/competitions/${id}/verify`).catch(() => null),
    ])
      .then(([detail, verify]) => { setComp(detail); setVerifyData(verify); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddRepo = async () => {
    if (!id || !newRepo.trim()) return;
    try {
      const { repos } = await addRepo(id, newRepo.trim());
      setComp((prev) => prev ? { ...prev, repos } : prev);
      setNewRepo('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRemoveRepo = async (repoUrl: string) => {
    if (!id) return;
    try {
      const { repos } = await removeRepo(id, repoUrl);
      setComp((prev) => prev ? { ...prev, repos } : prev);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleJudge = async () => {
    if (!id || !comp || !apiKey) return;
    setJudging(true);
    setError('');
    try {
      // 1. Sign update_status(1) — judging
      const tx1 = new Transaction();
      tx1.moveCall({
        target: `${PACKAGE_ID}::clearbox::update_status`,
        arguments: [tx1.object(comp.suiObjectId), tx1.pure.u8(1)],
      });
      const result1 = await signAndExecute({ transaction: tx1 });
      await suiClient.waitForTransaction({ digest: result1.digest });

      // 2. Trigger judging (synchronous, blocking)
      const judgeResult = await triggerJudging(id, apiKey, comp.model);

      // 3. Sign update_status(2) — completed
      const tx2 = new Transaction();
      tx2.moveCall({
        target: `${PACKAGE_ID}::clearbox::update_status`,
        arguments: [tx2.object(comp.suiObjectId), tx2.pure.u8(2)],
      });
      const result2 = await signAndExecute({ transaction: tx2 });
      await suiClient.waitForTransaction({ digest: result2.digest });

      // 4. Reload competition data
      const [detail, verify] = await Promise.all([
        fetchJson<CompetitionDetail>(`/competitions/${id}`),
        fetchJson<VerifyData>(`/competitions/${id}/verify`).catch(() => null),
      ]);
      setComp(detail);
      setVerifyData(verify);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setJudging(false);
    }
  };

  if (loading) return <p className="text-gray-400">Loading...</p>;
  if (!comp) return <p className="text-red-400">Competition not found.</p>;

  const isCompleted = comp.status === 'completed';
  const isJudging = comp.status === 'judging';
  const canAddRepos = comp.status === 'created';
  const canJudge = comp.status === 'created' && comp.repos.length > 0;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{comp.name}</h1>
        <p className="mt-1 text-sm text-gray-400">
          {comp.model} &middot;{' '}
          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
            isCompleted ? 'bg-green-900 text-green-200'
            : isJudging ? 'bg-blue-900 text-blue-200'
            : 'bg-yellow-900 text-yellow-200'
          }`}>
            {comp.status}
          </span>
        </p>
      </div>

      {/* Step indicator */}
      <div className="mb-8 flex items-center gap-0">
        <StepBadge step={1} label="Created" done />
        <StepLine done={comp.repos.length > 0} />
        <StepBadge step={2} label="Repos" done={comp.repos.length > 0} active={canAddRepos} />
        <StepLine done={isCompleted} />
        <StepBadge step={3} label={isCompleted ? 'Judged' : 'Judge'} done={isCompleted} active={isJudging} />
      </div>

      {/* Criteria display */}
      <div className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4">
        <div className="text-xs text-gray-500">Judging Criteria</div>
        <p className="mt-1 text-sm text-gray-300">{comp.prompt}</p>
      </div>

      {/* Repos section */}
      {!isCompleted && !isJudging && (
        <div className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4">
          <h3 className="mb-3 text-sm font-medium text-gray-100">Repositories</h3>
          {comp.repos.length > 0 && (
            <div className="mb-3 space-y-2">
              {comp.repos.map((r) => (
                <div key={r} className="flex items-center justify-between rounded border border-gray-700 bg-gray-950 px-3 py-2">
                  <span className="text-sm text-gray-300">{r}</span>
                  <button onClick={() => handleRemoveRepo(r)} className="text-xs text-red-400 hover:text-red-300">Remove</button>
                </div>
              ))}
            </div>
          )}
          {canAddRepos && (
            <div className="flex gap-2">
              <input type="url" value={newRepo} onChange={(e) => setNewRepo(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="flex-1 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none" />
              <button onClick={handleAddRepo}
                className="rounded-lg bg-gray-800 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700">+ Add</button>
            </div>
          )}
        </div>
      )}

      {/* Judge section */}
      {canJudge && (
        <div className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4">
          <h3 className="mb-3 text-sm font-medium text-gray-100">Start Judging</h3>
          <div className="mb-3">
            <label className="text-xs text-gray-500">Gemini API Key</label>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your Gemini API key"
              className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none" />
            <p className="mt-1 text-xs text-gray-600">Your API key is used once and never stored.</p>
          </div>
          <button onClick={handleJudge} disabled={judging || !apiKey}
            className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50">
            {judging ? 'Judging in progress...' : 'Start Judging (signs transaction)'}
          </button>
        </div>
      )}

      {isJudging && (
        <div className="mb-4 rounded-lg border border-blue-900 bg-blue-950/30 p-4 text-center">
          <p className="text-sm text-blue-200">Judging is in progress. Please wait...</p>
        </div>
      )}

      {/* Error */}
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {/* Results */}
      {isCompleted && comp.results.length > 0 && (
        <div className="space-y-4">
          {comp.results
            .sort((a, b) => b.overallScore - a.overallScore)
            .map((r) => {
              const vr = verifyData?.results.find((v) => v.repoUrl === r.repoUrl);
              const isExpanded = expandedRepo === r.repoUrl;
              return (
                <div key={r.repoUrl}>
                  <ScoreCard repoUrl={r.repoUrl} scores={r.scores} overallScore={r.overallScore}
                    onVerify={() => setExpandedRepo(isExpanded ? null : r.repoUrl)} showVerify={isExpanded} />
                  {isExpanded && vr && (
                    <VerifyPanel txDigest={r.txDigest} promptHash={comp.promptHash}
                      enclavePubkey={comp.enclavePubkey} signature={vr.signature} payloadJson={vr.payloadJson} />
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

// Helper components for the step indicator
function StepBadge({ step, label, done, active }: { step: number; label: string; done?: boolean; active?: boolean }) {
  const bg = done ? 'bg-indigo-600 text-white' : active ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-500';
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${bg}`}>
        {done ? '\u2713' : step}
      </div>
      <span className={`text-xs ${done ? 'text-gray-400' : active ? 'text-gray-100 font-medium' : 'text-gray-600'}`}>{label}</span>
    </div>
  );
}

function StepLine({ done }: { done?: boolean }) {
  return <div className={`mx-2 h-px flex-1 ${done ? 'bg-indigo-600' : 'bg-gray-700'}`} />;
}
```

- [ ] **Step 2: Verify it compiles**

Run: `cd frontend && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/ManageCompetition.tsx
git commit -m "feat(frontend): manage competition page with repos, API key, and judging"
```

---

### Task 10: Clean Up Old Pages and Final Integration

**Files:**
- Delete: `frontend/src/pages/Home.tsx`
- Delete: `frontend/src/pages/Create.tsx`
- Delete: `frontend/src/pages/Results.tsx`

- [ ] **Step 1: Delete old page files**

```bash
rm frontend/src/pages/Home.tsx frontend/src/pages/Create.tsx frontend/src/pages/Results.tsx
```

- [ ] **Step 2: Verify no remaining imports of old pages**

Run: `grep -r "from.*pages/Home\|from.*pages/Create\|from.*pages/Results" frontend/src/`
Expected: No output (all references removed when App.tsx was rewritten in Task 5).

- [ ] **Step 3: Add `.superpowers/` to `.gitignore`**

Check if it's already there, and add if not:

```bash
echo '.superpowers/' >> .gitignore
```

- [ ] **Step 4: Full compilation check**

Run: `cd frontend && npx tsc --noEmit && cd ../backend && npx tsc --noEmit`
Expected: No errors in either project.

- [ ] **Step 5: Manual smoke test**

Start all three services:
```bash
pnpm dev
```

Verify:
1. `http://localhost:5173/` — Landing page with two role cards
2. Click "I'm a Participant" — Shows competition directory at `/participant`
3. Click "I'm an Organizer" — Shows wallet connect prompt at `/organizer`
4. Nav bar shows correct links and role switch
5. Connect wallet — Shows organizer dashboard

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: remove old pages, update gitignore, finalize two-view redesign"
```
