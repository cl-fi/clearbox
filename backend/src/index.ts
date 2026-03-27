import express from 'express';
import cors from 'cors';
import {
  setCompetition,
  getCompetition,
  listCompetitions,
  updateCompetition,
} from './store.js';
import type { SubmissionData } from './store.js';
import type { JudgingProgress } from './store.js';
import {
  initSui,
  submitResultOnChain,
  fetchCompetitionsFromChain,
} from './sui.js';

const app = express();
app.use(cors());
app.use(express.json());

const JUDGING_SERVICE_URL = process.env.JUDGING_SERVICE_URL || 'http://localhost:3001';
const BACKEND_URL = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`;
const SUI_PRIVATE_KEY = process.env.SUI_PRIVATE_KEY || '';
const PACKAGE_ID = process.env.PACKAGE_ID || '';

function normalizeGitHubRepoUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (!['github.com', 'www.github.com'].includes(url.hostname.toLowerCase())) {
      return null;
    }

    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length !== 2) return null;

    const [owner, rawRepo] = segments;
    const repo = rawRepo.replace(/\.git$/i, '');
    if (!owner || !repo) return null;

    return `https://github.com/${owner}/${repo}`;
  } catch {
    return null;
  }
}

async function init(): Promise<void> {
  if (SUI_PRIVATE_KEY && PACKAGE_ID) {
    initSui(SUI_PRIVATE_KEY, PACKAGE_ID);
  } else {
    console.warn('SUI_PRIVATE_KEY or PACKAGE_ID not set — on-chain features disabled');
  }
}

function buildJudgingProgress(
  progress: Omit<JudgingProgress, 'updatedAt'>,
): JudgingProgress {
  return {
    ...progress,
    updatedAt: new Date().toISOString(),
  };
}

app.get('/api/enclave-pubkey', async (_req, res) => {
  try {
    const pubkeyRes = await fetch(`${JUDGING_SERVICE_URL}/public-key`);
    const data = (await pubkeyRes.json()) as { publicKey: string };
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Could not reach judging service' });
  }
});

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
      status: 'created', enclavePubkey, creator, results: [], txDigests: [], judgingProgress: null,
    });

    res.json({ id: suiObjectId, name, status: 'created' });
  } catch (err) {
    console.error('Register competition error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/competitions', async (_req, res) => {
  try {
    // Merge in-memory store with on-chain data
    const inMemory = listCompetitions();
    const inMemoryIds = new Set(inMemory.map((c) => c.suiObjectId));

    const onChain = await fetchCompetitionsFromChain();

    // Add on-chain competitions not already in memory
    // Skip completed/judging ones we have no local data for — they're stale ghosts
    for (const oc of onChain) {
      if (!inMemoryIds.has(oc.suiObjectId) && oc.status === 'created') {
        setCompetition(oc.suiObjectId, {
          suiObjectId: oc.suiObjectId,
          name: oc.name,
          prompt: '',
          promptHash: oc.promptHash,
          model: oc.model,
          repos: [],
          status: oc.status,
          enclavePubkey: oc.enclavePubkey,
          creator: oc.creator,
          results: [],
          txDigests: [],
          judgingProgress: null,
        });
      }
    }

    // Filter out competitions with no useful data (0 repos + 0 results)
    const all = listCompetitions()
      .filter((c) => c.repos.length > 0 || c.results.length > 0 || c.status === 'created')
      .map((c) => ({
        id: c.suiObjectId, name: c.name, model: c.model, status: c.status,
        repoCount: c.repos.length, creator: c.creator, judgingMessage: c.judgingProgress?.message ?? null,
      }));
    res.json(all);
  } catch (err) {
    console.error('List competitions error:', err);
    // Fallback to in-memory only
    const all = listCompetitions()
      .filter((c) => c.repos.length > 0 || c.results.length > 0 || c.status === 'created')
      .map((c) => ({
        id: c.suiObjectId, name: c.name, model: c.model, status: c.status,
        repoCount: c.repos.length, creator: c.creator, judgingMessage: c.judgingProgress?.message ?? null,
      }));
    res.json(all);
  }
});

app.get('/api/competitions/:id', async (req, res) => {
  let comp = getCompetition(req.params.id);
  if (!comp) {
    // Try fetching from chain
    try {
      const onChain = await fetchCompetitionsFromChain();
      const found = onChain.find((c) => c.suiObjectId === req.params.id);
      if (found) {
        setCompetition(found.suiObjectId, {
          suiObjectId: found.suiObjectId,
          name: found.name,
          prompt: '',
          promptHash: found.promptHash,
          model: found.model,
          repos: [],
          status: found.status,
          enclavePubkey: found.enclavePubkey,
          creator: found.creator,
          results: [],
          txDigests: [],
          judgingProgress: null,
        });
        comp = getCompetition(req.params.id)!;
      }
    } catch { /* fall through to 404 */ }
  }
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  res.json(comp);
});

// POST /api/competitions/:id/repos — add a repo
app.post('/api/competitions/:id/repos', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  const { repoUrl } = req.body as { repoUrl: string };
  if (!repoUrl) { res.status(400).json({ error: 'repoUrl is required' }); return; }

  const normalizedRepoUrl = normalizeGitHubRepoUrl(repoUrl);
  if (!normalizedRepoUrl) {
    res.status(400).json({ error: 'Please enter a valid GitHub repository URL like https://github.com/owner/repo' });
    return;
  }

  const alreadyExists = comp.repos.some((existing) => existing.toLowerCase() === normalizedRepoUrl.toLowerCase());
  if (alreadyExists) {
    res.status(409).json({ error: 'That repository has already been added to this competition' });
    return;
  }

  const repos = [...comp.repos, normalizedRepoUrl];
  updateCompetition(comp.suiObjectId, { repos });
  res.json({ repos });
});

// DELETE /api/competitions/:id/repos — remove a repo
app.delete('/api/competitions/:id/repos', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  const { repoUrl } = req.body as { repoUrl: string };
  const normalizedRepoUrl = normalizeGitHubRepoUrl(repoUrl) || repoUrl.trim();
  const repos = comp.repos.filter((r) => r.toLowerCase() !== normalizedRepoUrl.toLowerCase());
  updateCompetition(comp.suiObjectId, { repos });
  res.json({ repos });
});

app.post('/api/competitions/:id/judge', async (req, res) => {
  let comp = getCompetition(req.params.id);
  try {
    if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }

    const { apiKey, model } = req.body as { apiKey: string; model: string };
    if (!apiKey) { res.status(400).json({ error: 'apiKey is required' }); return; }
    if (!SUI_PRIVATE_KEY || !PACKAGE_ID) {
      res.status(500).json({ error: 'Server missing SUI_PRIVATE_KEY or PACKAGE_ID — cannot submit results on-chain' });
      return;
    }

    updateCompetition(comp.suiObjectId, {
      status: 'judging',
      judgingProgress: buildJudgingProgress({
        totalRepos: comp.repos.length,
        completedRepos: 0,
        currentRepo: comp.repos[0] ?? null,
        step: 'queued',
        message: `Queued ${comp.repos.length} repos for judging`,
      }),
    });

    const judgeRes = await fetch(`${JUDGING_SERVICE_URL}/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: comp.prompt, model: model || comp.model, repos: comp.repos,
        competitionId: comp.suiObjectId, apiKey,
        callbackUrl: `${BACKEND_URL}/api/competitions/${comp.suiObjectId}/judging-progress`,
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

    for (const [index, r] of judgeData.results.entries()) {
      updateCompetition(comp.suiObjectId, {
        judgingProgress: buildJudgingProgress({
          totalRepos: comp.repos.length,
          completedRepos: index,
          currentRepo: r.payload.repoUrl,
          step: 'submitting_onchain',
          message: `Submitting signed result ${index + 1}/${comp.repos.length} on-chain`,
        }),
      });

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

    updateCompetition(comp.suiObjectId, {
      status: 'completed',
      results: submissions,
      txDigests,
      judgingProgress: buildJudgingProgress({
        totalRepos: comp.repos.length,
        completedRepos: comp.repos.length,
        currentRepo: null,
        step: 'completed',
        message: `Completed judging for ${comp.repos.length} repos`,
      }),
    });
    res.json({ status: 'completed', results: submissions });
  } catch (err) {
    console.error('Judge error:', err);
    if (comp) {
      updateCompetition(comp.suiObjectId, {
        judgingProgress: buildJudgingProgress({
          totalRepos: comp.repos.length,
          completedRepos: comp.results.length,
          currentRepo: null,
          step: 'error',
          message: `Judging failed: ${(err as Error).message}`,
        }),
      });
    }
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/competitions/:id/judging-progress', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }

  const {
    totalRepos,
    completedRepos,
    currentRepo,
    step,
    message,
  } = req.body as {
    totalRepos: number;
    completedRepos: number;
    currentRepo: string | null;
    step: string;
    message: string;
  };

  updateCompetition(comp.suiObjectId, {
    judgingProgress: buildJudgingProgress({
      totalRepos,
      completedRepos,
      currentRepo,
      step,
      message,
    }),
  });

  res.json({ ok: true });
});

app.get('/api/competitions/:id/verify', async (req, res) => {
  let comp = getCompetition(req.params.id);
  if (!comp) {
    // Try recovering from chain
    try {
      const onChain = await fetchCompetitionsFromChain();
      const found = onChain.find((c) => c.suiObjectId === req.params.id);
      if (found) {
        setCompetition(found.suiObjectId, {
          suiObjectId: found.suiObjectId, name: found.name, prompt: '',
          promptHash: found.promptHash, model: found.model, repos: [],
          status: found.status, enclavePubkey: found.enclavePubkey,
          creator: found.creator, results: [], txDigests: [], judgingProgress: null,
        });
        comp = getCompetition(req.params.id)!;
      }
    } catch { /* fall through to 404 */ }
  }
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  res.json({
    competitionId: comp.suiObjectId, promptHash: comp.promptHash, enclavePubkey: comp.enclavePubkey,
    results: comp.results.map((r) => ({
      repoUrl: r.repoUrl, txDigest: r.txDigest, submissionObjectId: r.suiObjectId,
      signature: r.signature, payloadJson: r.payloadJson,
    })),
  });
});

const PORT = process.env.PORT || 3000;
init().then(() => { app.listen(PORT, () => { console.log(`Backend running on port ${PORT}`); }); });
