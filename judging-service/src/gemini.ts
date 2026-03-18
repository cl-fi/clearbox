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
