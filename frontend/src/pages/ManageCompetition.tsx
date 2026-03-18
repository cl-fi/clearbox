// frontend/src/pages/ManageCompetition.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchJson, addRepo, removeRepo, triggerJudging } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';
import { PACKAGE_ID } from '../config.js';

export default function ManageCompetition() {
  const { id } = useParams<{ id: string }>();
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

  const [comp, setComp] = useState<CompetitionDetail | null>(null);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [newRepo, setNewRepo] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [judging, setJudging] = useState(false);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetchJson<CompetitionDetail>(`/competitions/${id}`),
      fetchJson<VerifyData>(`/competitions/${id}/verify`).catch(() => null),
    ])
      .then(([detail, verify]) => { setComp(detail); setVerifyData(verify); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddRepo = async () => {
    if (!id || !newRepo.trim()) return;
    try {
      const { repos } = await addRepo(id, newRepo.trim());
      setComp((prev) => prev ? { ...prev, repos } : prev);
      setNewRepo('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRemoveRepo = async (repoUrl: string) => {
    if (!id) return;
    try {
      const { repos } = await removeRepo(id, repoUrl);
      setComp((prev) => prev ? { ...prev, repos } : prev);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleJudge = async () => {
    if (!id || !comp || !apiKey) return;
    setJudging(true);
    setError('');
    try {
      // 1. Sign update_status(1) — judging
      const tx1 = new Transaction();
      tx1.moveCall({
        target: `${PACKAGE_ID}::clearbox::update_status`,
        arguments: [tx1.object(comp.suiObjectId), tx1.pure.u8(1)],
      });
      const result1 = await signAndExecute({ transaction: tx1 });
      const digest1 = (result1 as { digest: string }).digest;
      await suiClient.waitForTransaction({ digest: digest1 });

      // 2. Trigger judging (synchronous, blocking)
      await triggerJudging(id, apiKey, comp.model);

      // 3. Sign update_status(2) — completed
      const tx2 = new Transaction();
      tx2.moveCall({
        target: `${PACKAGE_ID}::clearbox::update_status`,
        arguments: [tx2.object(comp.suiObjectId), tx2.pure.u8(2)],
      });
      const result2 = await signAndExecute({ transaction: tx2 });
      const digest2 = (result2 as { digest: string }).digest;
      await suiClient.waitForTransaction({ digest: digest2 });

      // 4. Reload competition data
      const [detail, verify] = await Promise.all([
        fetchJson<CompetitionDetail>(`/competitions/${id}`),
        fetchJson<VerifyData>(`/competitions/${id}/verify`).catch(() => null),
      ]);
      setComp(detail);
      setVerifyData(verify);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setJudging(false);
    }
  };

  if (loading) return <p className="text-gray-400">Loading...</p>;
  if (!comp) return <p className="text-red-400">Competition not found.</p>;

  const isCompleted = comp.status === 'completed';
  const isJudging = comp.status === 'judging';
  const canAddRepos = comp.status === 'created';
  const canJudge = comp.status === 'created' && comp.repos.length > 0;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{comp.name}</h1>
        <p className="mt-1 text-sm text-gray-400">
          {comp.model} &middot;{' '}
          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
            isCompleted ? 'bg-green-900 text-green-200'
            : isJudging ? 'bg-blue-900 text-blue-200'
            : 'bg-yellow-900 text-yellow-200'
          }`}>
            {comp.status}
          </span>
        </p>
      </div>

      {/* Step indicator */}
      <div className="mb-8 flex items-center gap-0">
        <StepBadge step={1} label="Created" done />
        <StepLine done={comp.repos.length > 0} />
        <StepBadge step={2} label="Repos" done={comp.repos.length > 0} active={canAddRepos} />
        <StepLine done={isCompleted} />
        <StepBadge step={3} label={isCompleted ? 'Judged' : 'Judge'} done={isCompleted} active={isJudging} />
      </div>

      {/* Criteria display */}
      <div className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4">
        <div className="text-xs text-gray-500">Judging Criteria</div>
        <p className="mt-1 text-sm text-gray-300">{comp.prompt}</p>
      </div>

      {/* Repos section */}
      {!isCompleted && !isJudging && (
        <div className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4">
          <h3 className="mb-3 text-sm font-medium text-gray-100">Repositories</h3>
          {comp.repos.length > 0 && (
            <div className="mb-3 space-y-2">
              {comp.repos.map((r) => (
                <div key={r} className="flex items-center justify-between rounded border border-gray-700 bg-gray-950 px-3 py-2">
                  <span className="text-sm text-gray-300">{r}</span>
                  <button onClick={() => handleRemoveRepo(r)} className="text-xs text-red-400 hover:text-red-300">Remove</button>
                </div>
              ))}
            </div>
          )}
          {canAddRepos && (
            <div className="flex gap-2">
              <input type="url" value={newRepo} onChange={(e) => setNewRepo(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="flex-1 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none" />
              <button onClick={handleAddRepo}
                className="rounded-lg bg-gray-800 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700">+ Add</button>
            </div>
          )}
        </div>
      )}

      {/* Judge section */}
      {canJudge && (
        <div className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4">
          <h3 className="mb-3 text-sm font-medium text-gray-100">Start Judging</h3>
          <div className="mb-3">
            <label className="text-xs text-gray-500">Gemini API Key</label>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your Gemini API key"
              className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none" />
            <p className="mt-1 text-xs text-gray-600">Your API key is used once and never stored.</p>
          </div>
          <button onClick={handleJudge} disabled={judging || !apiKey}
            className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50">
            {judging ? 'Judging in progress...' : 'Start Judging (signs transaction)'}
          </button>
        </div>
      )}

      {isJudging && (
        <div className="mb-4 rounded-lg border border-blue-900 bg-blue-950/30 p-4 text-center">
          <p className="text-sm text-blue-200">Judging is in progress. Please wait...</p>
        </div>
      )}

      {/* Error */}
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {/* Results */}
      {isCompleted && comp.results.length > 0 && (
        <div className="space-y-4">
          {comp.results
            .sort((a, b) => b.overallScore - a.overallScore)
            .map((r) => {
              const vr = verifyData?.results.find((v) => v.repoUrl === r.repoUrl);
              const isExpanded = expandedRepo === r.repoUrl;
              return (
                <div key={r.repoUrl}>
                  <ScoreCard repoUrl={r.repoUrl} scores={r.scores} overallScore={r.overallScore}
                    onVerify={() => setExpandedRepo(isExpanded ? null : r.repoUrl)} showVerify={isExpanded} />
                  {isExpanded && vr && (
                    <VerifyPanel txDigest={r.txDigest} promptHash={comp.promptHash}
                      enclavePubkey={comp.enclavePubkey} signature={vr.signature} payloadJson={vr.payloadJson} />
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

// Helper components for the step indicator
function StepBadge({ step, label, done, active }: { step: number; label: string; done?: boolean; active?: boolean }) {
  const bg = done ? 'bg-indigo-600 text-white' : active ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-500';
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${bg}`}>
        {done ? '\u2713' : step}
      </div>
      <span className={`text-xs ${done ? 'text-gray-400' : active ? 'text-gray-100 font-medium' : 'text-gray-600'}`}>{label}</span>
    </div>
  );
}

function StepLine({ done }: { done?: boolean }) {
  return <div className={`mx-2 h-px flex-1 ${done ? 'bg-indigo-600' : 'bg-gray-700'}`} />;
}
