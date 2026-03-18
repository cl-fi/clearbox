import * as ed from '@noble/ed25519';
import { sha512 } from '@noble/hashes/sha512';
import { createHash } from 'node:crypto';

// noble/ed25519 v2 requires setting sha512
ed.etc.sha512Sync = (...m: Uint8Array[]) => {
  const h = sha512.create();
  m.forEach((b) => h.update(b));
  return h.digest();
};

let privateKey: Uint8Array;
let publicKey: Uint8Array;

export function initKeypair(): void {
  privateKey = ed.utils.randomPrivateKey();
  publicKey = ed.getPublicKey(privateKey);
  console.log('Keypair generated. Public key:', Buffer.from(publicKey).toString('hex'));
}

export function getPublicKey(): string {
  return Buffer.from(publicKey).toString('hex');
}

export function getPublicKeyBytes(): Uint8Array {
  return publicKey;
}

export interface JudgingPayload {
  competitionId: string;
  model: string;
  overallScore: number;
  promptHash: string;
  repoUrl: string;
  scores: { comment: string; criterion: string; score: number }[];
  timestamp: number;
}

export function buildPayload(
  competitionId: string,
  repoUrl: string,
  scores: { criterion: string; score: number; comment: string }[],
  overallScore: number,
  promptHash: string,
  model: string,
): JudgingPayload {
  const sortedScores = scores
    .map((s) => ({ comment: s.comment, criterion: s.criterion, score: s.score }))
    .sort((a, b) => a.criterion.localeCompare(b.criterion));

  return {
    competitionId,
    model,
    overallScore,
    promptHash,
    repoUrl,
    scores: sortedScores,
    timestamp: Math.floor(Date.now() / 1000),
  };
}

export function serializePayload(payload: JudgingPayload): string {
  return JSON.stringify(payload);
}

export function signPayload(payloadJson: string): string {
  const msgBytes = new TextEncoder().encode(payloadJson);
  const sig = ed.sign(msgBytes, privateKey);
  return Buffer.from(sig).toString('hex');
}

export function hashPrompt(prompt: string): string {
  return createHash('sha256').update(prompt).digest('hex');
}
