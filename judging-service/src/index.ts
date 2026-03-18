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
}

app.post('/judge', async (req, res) => {
  try {
    const { prompt, model, repos, competitionId, apiKey } = req.body as JudgeRequest;
    const promptHash = hashPrompt(prompt);

    const results = [];
    for (const repoUrl of repos) {
      console.log(`Judging ${repoUrl}...`);

      // 1. Fetch README
      const readme = await fetchReadme(repoUrl);

      // 2. Call Gemini
      const judgingResult = await judgeWithGemini(prompt, readme, model, apiKey);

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
