import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchEnclavePubkey, registerCompetition } from '../api.js';
import { PACKAGE_ID } from '../config.js';

export default function CreateCompetition() {
  const navigate = useNavigate();
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction({
    execute: async ({ bytes, signature }) => {
      const result = await suiClient.executeTransactionBlock({
        transactionBlock: bytes,
        signature,
        options: { showEffects: true },
      });
      return { digest: result.digest, effects: result.effects };
    },
  });

  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('gemini-3-flash-preview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setLoading(true);
    setError('');

    try {
      // 1. Fetch enclave public key
      const enclavePubkey = await fetchEnclavePubkey();

      // 2. Hash the prompt (SHA-256)
      const promptBytes = new TextEncoder().encode(prompt);
      const hashBuffer = await crypto.subtle.digest('SHA-256', promptBytes);
      const promptHashBytes = Array.from(new Uint8Array(hashBuffer));

      // 3. Decode enclave pubkey hex to bytes
      const enclavePubkeyBytes = Array.from(
        new Uint8Array(
          (enclavePubkey.match(/.{1,2}/g) ?? []).map((b) => parseInt(b, 16)),
        ),
      );

      // 4. Build the transaction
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

      // 5. Sign and execute with wallet
      const result = await signAndExecute({ transaction: tx });

      // 6. Extract digest — result may be from the custom execute above
      const digest = (result as { digest: string }).digest;
      if (!digest) throw new Error('No transaction digest returned');

      // 7. Wait and find the created shared object
      await suiClient.waitForTransaction({ digest });
      const txDetails = await suiClient.getTransactionBlock({
        digest,
        options: { showEffects: true },
      });
      const created = txDetails.effects?.created;
      const competitionObj = created?.find(
        (obj) => obj.owner && typeof obj.owner === 'object' && 'Shared' in obj.owner,
      );
      if (!competitionObj) throw new Error('Competition object not found in transaction');
      const suiObjectId = competitionObj.reference.objectId;

      // 8. Register in backend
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
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-8 text-2xl font-bold">Create Competition</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-300">Competition Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Changsha Hackathon 2026"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300">Judging Criteria Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
            rows={6}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Score each project on: Innovation (0-100), Technical Complexity (0-100), Presentation Quality (0-100)"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300">AI Model</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="gemini-3-flash-preview">Gemini 3 Flash Preview</option>
            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
          </select>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Creating on chain...' : 'Create Competition (signs transaction)'}
        </button>
      </form>
    </div>
  );
}
