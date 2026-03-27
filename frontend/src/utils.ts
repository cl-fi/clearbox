import type { CompetitionDetail } from './api.js';

const SUI_EXPLORER_BASE = 'https://explorer.sui.io';

export function normalizeGitHubRepoUrl(input: string): string | null {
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

export function getSuiExplorerTransactionUrl(txDigest: string): string {
  return `${SUI_EXPLORER_BASE}/txblock/${txDigest}?network=testnet`;
}

export function getSuiExplorerObjectUrl(objectId: string): string {
  return `${SUI_EXPLORER_BASE}/object/${objectId}?network=testnet`;
}

export async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'absolute';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function escapeCsvField(value: string | number): string {
  const text = String(value);
  if (/["\n,]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function downloadCompetitionResultsCsv(comp: CompetitionDetail): void {
  const header = [
    'competitionName',
    'competitionId',
    'model',
    'promptHash',
    'repoUrl',
    'overallScore',
    'criterion',
    'criterionScore',
    'comment',
    'txDigest',
    'submissionObjectId',
  ];

  const rows = comp.results.flatMap((result) =>
    result.scores.map((score) => [
      comp.name,
      comp.suiObjectId,
      comp.model,
      comp.promptHash,
      result.repoUrl,
      result.overallScore,
      score.criterion,
      score.score,
      score.comment,
      result.txDigest,
      result.suiObjectId,
    ]),
  );

  const csv = [header, ...rows]
    .map((row) => row.map(escapeCsvField).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = comp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  link.href = url;
  link.download = `${safeName || 'competition-results'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
