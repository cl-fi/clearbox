export interface CompetitionData {
  suiObjectId: string;
  name: string;
  prompt: string;
  promptHash: string;
  model: string;
  repos: string[];
  status: 'created' | 'judging' | 'completed';
  enclavePubkey: string;
  creator: string;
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
