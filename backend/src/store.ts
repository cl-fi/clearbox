import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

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
  judgingProgress: JudgingProgress | null;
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

export interface JudgingProgress {
  totalRepos: number;
  completedRepos: number;
  currentRepo: string | null;
  step: string;
  message: string;
  updatedAt: string;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const DATA_FILE = join(DATA_DIR, 'competitions.json');

const competitions = new Map<string, CompetitionData>();

// Load persisted data on startup
function loadFromDisk(): void {
  try {
    if (existsSync(DATA_FILE)) {
      const raw = readFileSync(DATA_FILE, 'utf-8');
      const entries = JSON.parse(raw) as [string, CompetitionData][];
      for (const [id, data] of entries) {
        competitions.set(id, data);
      }
      console.log(`Loaded ${entries.length} competitions from disk`);
    }
  } catch (err) {
    console.warn('Failed to load persisted data:', err);
  }
}

function saveToDisk(): void {
  try {
    if (!existsSync(DATA_DIR)) {
      mkdirSync(DATA_DIR, { recursive: true });
    }
    const entries = Array.from(competitions.entries());
    writeFileSync(DATA_FILE, JSON.stringify(entries, null, 2));
  } catch (err) {
    console.warn('Failed to persist data:', err);
  }
}

// Initialize on module load
loadFromDisk();

export function setCompetition(id: string, data: CompetitionData): void {
  competitions.set(id, data);
  saveToDisk();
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
    saveToDisk();
  }
}
