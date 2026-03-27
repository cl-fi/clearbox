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
  apiKey: string;
  callbackUrl?: string;
}

async function reportProgress(
  callbackUrl: string | undefined,
  progress: {
    totalRepos: number;
    completedRepos: number;
    currentRepo: string | null;
    step: string;
    message: string;
  },
): Promise<void> {
  if (!callbackUrl) return;

  try {
    await fetch(callbackUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(progress),
    });
  } catch (err) {
    console.warn('Failed to report progress:', err);
  }
}

app.post('/judge', async (req, res) => {
  try {
    const { prompt, model, repos, competitionId, apiKey, callbackUrl } = req.body as JudgeRequest;
    const promptHash = hashPrompt(prompt);

    const results = [];
    for (const [index, repoUrl] of repos.entries()) {
      console.log(`Judging ${repoUrl}...`);

      await reportProgress(callbackUrl, {
        totalRepos: repos.length,
        completedRepos: index,
        currentRepo: repoUrl,
        step: 'fetching_readme',
        message: `Fetching README ${index + 1}/${repos.length}`,
      });

      // 1. Fetch README
      const readme = await fetchReadme(repoUrl);

      await reportProgress(callbackUrl, {
        totalRepos: repos.length,
        completedRepos: index,
        currentRepo: repoUrl,
        step: 'scoring',
        message: `Scoring repo ${index + 1}/${repos.length} with ${model}`,
      });

      // 2. Call Gemini
      const judgingResult = await judgeWithGemini(prompt, readme, model, apiKey);

      await reportProgress(callbackUrl, {
        totalRepos: repos.length,
        completedRepos: index,
        currentRepo: repoUrl,
        step: 'signing',
        message: `Signing result ${index + 1}/${repos.length}`,
      });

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

      await reportProgress(callbackUrl, {
        totalRepos: repos.length,
        completedRepos: index + 1,
        currentRepo: repoUrl,
        step: 'repo_scored',
        message: `Finished scoring repo ${index + 1}/${repos.length}`,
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
