const BASE = '/api';

/**
 * Retry wrapper for Sui RPC calls that may fail with transient 502/503 errors.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 4,
  baseDelay = 1000,
): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const msg = (err as Error).message || '';
      const isTransient = /502|503|504|ECONNREFUSED|ETIMEDOUT|fetch failed/i.test(msg);
      if (!isTransient || attempt === maxAttempts) throw err;
      const delay = baseDelay * 2 ** (attempt - 1);
      console.warn(`Retry ${attempt}/${maxAttempts} after ${delay}ms:`, msg);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw new Error('withRetry: unreachable');
}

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
  creator: string;
  judgingMessage?: string | null;
}

export interface JudgingProgress {
  totalRepos: number;
  completedRepos: number;
  currentRepo: string | null;
  step: string;
  message: string;
  updatedAt: string;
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
  creator: string;
  judgingProgress: JudgingProgress | null;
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
