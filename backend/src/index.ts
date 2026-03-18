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

const JUDGING_SERVICE_URL = process.env.JUDGING_SERVICE_URL || 'http://localhost:3001';
const SUI_PRIVATE_KEY = process.env.SUI_PRIVATE_KEY || '';
const PACKAGE_ID = process.env.PACKAGE_ID || '';

let enclavePubkey = '';

async function init(): Promise<void> {
  if (SUI_PRIVATE_KEY && PACKAGE_ID) {
    initSui(SUI_PRIVATE_KEY, PACKAGE_ID);
  } else {
    console.warn('SUI_PRIVATE_KEY or PACKAGE_ID not set — on-chain features disabled');
  }

  try {
    const res = await fetch(`${JUDGING_SERVICE_URL}/public-key`);
    const data = (await res.json()) as { publicKey: string };
    enclavePubkey = data.publicKey;
    console.log(`Judging service public key: ${enclavePubkey}`);
  } catch {
    console.warn('Could not fetch judging service public key — is it running?');
  }
}

app.post('/api/competitions', async (req, res) => {
  try {
    const { name, prompt, model, repos } = req.body as {
      name: string;
      prompt: string;
      model: string;
      repos: string[];
    };

    const { createHash } = await import('node:crypto');
    const promptHash = createHash('sha256').update(prompt).digest('hex');

    const suiObjectId = await createCompetitionOnChain(name, promptHash, model, enclavePubkey);

    setCompetition(suiObjectId, {
      suiObjectId, name, prompt, promptHash, model, repos,
      status: 'created', enclavePubkey, results: [], txDigests: [],
    });

    res.json({ id: suiObjectId, name, status: 'created' });
  } catch (err) {
    console.error('Create competition error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/competitions', (_req, res) => {
  const all = listCompetitions().map((c) => ({
    id: c.suiObjectId, name: c.name, model: c.model, status: c.status, repoCount: c.repos.length,
  }));
  res.json(all);
});

app.get('/api/competitions/:id', (req, res) => {
  const comp = getCompetition(req.params.id);
  if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }
  res.json(comp);
});

app.post('/api/competitions/:id/judge', async (req, res) => {
  try {
    const comp = getCompetition(req.params.id);
    if (!comp) { res.status(404).json({ error: 'Competition not found' }); return; }

    await updateStatusOnChain(comp.suiObjectId, 1);
    updateCompetition(comp.suiObjectId, { status: 'judging' });

    const judgeRes = await fetch(`${JUDGING_SERVICE_URL}/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: comp.prompt, model: comp.model, repos: comp.repos, competitionId: comp.suiObjectId,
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

    await updateStatusOnChain(comp.suiObjectId, 2);
    updateCompetition(comp.suiObjectId, { status: 'completed', results: submissions, txDigests });

    res.json({ status: 'completed', results: submissions });
  } catch (err) {
    console.error('Judge error:', err);
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/competitions/:id/verify', (req, res) => {
  const comp = getCompetition(req.params.id);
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
