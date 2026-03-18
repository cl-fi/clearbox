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
