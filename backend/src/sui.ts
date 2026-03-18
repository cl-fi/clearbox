import { Transaction } from '@mysten/sui/transactions';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';

const client = new SuiClient({ url: getFullnodeUrl('testnet') });

let keypair: Ed25519Keypair;
let packageId: string;

export function initSui(privKeyBase64: string, pkgId: string): void {
  keypair = Ed25519Keypair.fromSecretKey(Buffer.from(privKeyBase64, 'base64'));
  packageId = pkgId;
  console.log(`Sui address: ${keypair.toSuiAddress()}`);
  console.log(`Package ID: ${packageId}`);
}

export function getSuiAddress(): string {
  return keypair.toSuiAddress();
}

export async function createCompetitionOnChain(
  name: string,
  promptHash: string,
  model: string,
  enclavePubkey: string,
): Promise<string> {
  const tx = new Transaction();

  tx.moveCall({
    target: `${packageId}::clearbox::create_competition`,
    arguments: [
      tx.pure.string(name),
      tx.pure.vector('u8', Array.from(Buffer.from(promptHash, 'hex'))),
      tx.pure.string(model),
      tx.pure.vector('u8', Array.from(Buffer.from(enclavePubkey, 'hex'))),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    options: { showEffects: true, showEvents: true },
  });

  await client.waitForTransaction({ digest: result.digest });

  const created = result.effects?.created;
  if (!created || created.length === 0) {
    throw new Error('No objects created in transaction');
  }

  const competitionObj = created.find(
    (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
  );
  if (!competitionObj) {
    throw new Error('Competition shared object not found in transaction effects');
  }

  return competitionObj.reference.objectId;
}

export async function submitResultOnChain(
  competitionId: string,
  repoUrl: string,
  criteria: string[],
  scores: number[],
  comments: string[],
  overallScore: number,
  signedPayload: string,
  signature: string,
): Promise<{ txDigest: string; submissionId: string }> {
  const tx = new Transaction();

  tx.moveCall({
    target: `${packageId}::clearbox::submit_result`,
    arguments: [
      tx.object(competitionId),
      tx.pure.string(repoUrl),
      tx.pure.vector('string', criteria),
      tx.pure.vector('u64', scores.map((s) => BigInt(s))),
      tx.pure.vector('string', comments),
      tx.pure.u64(BigInt(overallScore)),
      tx.pure.vector('u8', Array.from(new TextEncoder().encode(signedPayload))),
      tx.pure.vector('u8', Array.from(Buffer.from(signature, 'hex'))),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    options: { showEffects: true },
  });

  await client.waitForTransaction({ digest: result.digest });

  const created = result.effects?.created;
  const submissionObj = created?.find(
    (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
  );

  return {
    txDigest: result.digest,
    submissionId: submissionObj?.reference.objectId ?? '',
  };
}

export async function updateStatusOnChain(
  competitionId: string,
  newStatus: number,
): Promise<string> {
  const tx = new Transaction();

  tx.moveCall({
    target: `${packageId}::clearbox::update_status`,
    arguments: [
      tx.object(competitionId),
      tx.pure.u8(newStatus),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
  });

  await client.waitForTransaction({ digest: result.digest });
  return result.digest;
}

export { client };
