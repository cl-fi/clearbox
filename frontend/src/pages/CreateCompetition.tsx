import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchEnclavePubkey, registerCompetition, withRetry } from '../api.js';
import { PACKAGE_ID } from '../config.js';

export default function CreateCompetition() {
  const navigate = useNavigate();
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction({
    execute: async ({ bytes, signature }) =>
      withRetry(async () => {
        const result = await suiClient.executeTransactionBlock({
          transactionBlock: bytes,
          signature,
          options: { showEffects: true },
        });
        return { digest: result.digest, effects: result.effects };
      }),
  });

  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState(
    'Score each project on the following criteria (0-100 each):\n\n' +
    '1. Innovation — How original and creative is the idea? Does it solve a real problem in a novel way?\n' +
    '2. Technical Complexity — How technically impressive is the implementation? Consider architecture, algorithms, and use of technology.\n' +
    '3. Completeness — Is the project functional and demo-ready? Does it deliver on its stated goals?\n' +
    '4. Presentation Quality — How well is the project documented? Is the README clear and compelling?\n\n' +
    'Provide a short comment for each criterion explaining the score.'
  );
  const [model, setModel] = useState('gemini-3-flash-preview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setLoading(true);
    setError('');

    try {
      const enclavePubkey = await fetchEnclavePubkey();

      const promptBytes = new TextEncoder().encode(prompt);
      const hashBuffer = await crypto.subtle.digest('SHA-256', promptBytes);
      const promptHashBytes = Array.from(new Uint8Array(hashBuffer));

      const enclavePubkeyBytes = Array.from(
        new Uint8Array(
          (enclavePubkey.match(/.{1,2}/g) ?? []).map((b) => parseInt(b, 16)),
        ),
      );

      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::clearbox::create_competition`,
        arguments: [
          tx.pure.string(name),
          tx.pure.vector('u8', promptHashBytes),
          tx.pure.string(model),
          tx.pure.vector('u8', enclavePubkeyBytes),
        ],
      });

      const result = await signAndExecute({ transaction: tx });
      const digest = (result as { digest: string }).digest;
      if (!digest) throw new Error('No transaction digest returned');

      await withRetry(() => suiClient.waitForTransaction({ digest }));
      const txDetails = await withRetry(() => suiClient.getTransactionBlock({
        digest,
        options: { showEffects: true },
      }));
      const created = txDetails.effects?.created;
      const competitionObj = created?.find(
        (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
      );
      if (!competitionObj) throw new Error('Competition object not found in transaction');
      const suiObjectId = competitionObj.reference.objectId;

      await registerCompetition({
        suiObjectId,
        name,
        prompt,
        model,
        enclavePubkey,
        creator: account.address,
      });

      navigate(`/organizer/competition/${suiObjectId}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in-up mx-auto max-w-2xl">
      {/* Header */}
      <div className="mb-10">
        <h1 className="font-display text-3xl font-700">Create Competition</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Define your judging criteria and deploy them on-chain. Once created, the criteria hash is immutable.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Competition Name */}
        <div>
          <label className="block text-sm font-display font-600 text-text mb-2">
            Competition Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="input-dark"
            placeholder="Changsha Hackathon 2026"
          />
        </div>

        {/* Judging Criteria */}
        <div>
          <label className="block text-sm font-display font-600 text-text mb-2">
            Judging Criteria Prompt
          </label>
          <p className="text-xs text-text-tertiary mb-3">
            This prompt will be hashed (SHA-256) and stored on-chain. It cannot be changed after creation.
          </p>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
            rows={6}
            className="input-dark resize-none"
            placeholder="Score each project on: Innovation (0-100), Technical Complexity (0-100), Presentation Quality (0-100). Provide detailed comments for each criterion."
          />
        </div>

        {/* Model Selection */}
        <div>
          <label className="block text-sm font-display font-600 text-text mb-2">
            AI Model
          </label>
          <div className="relative">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="input-dark appearance-none cursor-pointer pr-10"
            >
              <option value="gemini-3-flash-preview">Gemini 3 Flash Preview</option>
              <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
            </select>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-tertiary">
              <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-rose/20 bg-rose-glow px-4 py-3 text-sm text-rose">
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="btn-glow w-full text-sm"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-3">
              <div className="h-4 w-4 rounded-full border-2 border-void/30 border-t-void animate-spin" />
              Creating on chain...
            </span>
          ) : (
            'Create Competition (signs transaction)'
          )}
        </button>

        {/* Info */}
        <p className="text-center text-xs text-text-tertiary">
          This will sign a Sui transaction with your connected wallet to create the competition on-chain.
        </p>
      </form>
    </div>
  );
}
