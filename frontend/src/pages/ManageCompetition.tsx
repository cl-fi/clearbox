import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchJson, addRepo, removeRepo, triggerJudging, withRetry } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';
import { PACKAGE_ID } from '../config.js';
import {
  downloadCompetitionResultsCsv,
  getSuiExplorerObjectUrl,
  normalizeGitHubRepoUrl,
} from '../utils.js';

export default function ManageCompetition() {
  const { id } = useParams<{ id: string }>();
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

  const [comp, setComp] = useState<CompetitionDetail | null>(null);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [newRepo, setNewRepo] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [judging, setJudging] = useState(false);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadCompetition = async (showSpinner = false) => {
    if (!id) return;
    if (showSpinner) setLoading(true);
    try {
      const detail = await fetchJson<CompetitionDetail>(`/competitions/${id}`);
      setComp(detail);
      if (detail.status === 'completed') {
        const verify = await fetchJson<VerifyData>(`/competitions/${id}/verify`).catch(() => null);
        setVerifyData(verify);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    void loadCompetition(true);
  }, [id]);

  useEffect(() => {
    if (!id || (comp?.status !== 'judging' && !judging)) return;

    const timer = window.setInterval(() => {
      void loadCompetition(false);
    }, 2000);

    return () => window.clearInterval(timer);
  }, [id, comp?.status, judging]);

  const handleAddRepo = async () => {
    if (!id || !newRepo.trim()) return;
    const normalizedRepoUrl = normalizeGitHubRepoUrl(newRepo);
    if (!normalizedRepoUrl) {
      setError('Please enter a valid GitHub repository URL like https://github.com/owner/repo');
      return;
    }

    try {
      setError('');
      const { repos } = await addRepo(id, normalizedRepoUrl);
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
      setComp((prev) => prev ? ({
        ...prev,
        status: 'judging',
        judgingProgress: {
          totalRepos: prev.repos.length,
          completedRepos: 0,
          currentRepo: prev.repos[0] ?? null,
          step: 'queued',
          message: `Queued ${prev.repos.length} repos for judging`,
          updatedAt: new Date().toISOString(),
        },
      }) : prev);

      const tx1 = new Transaction();
      tx1.moveCall({
        target: `${PACKAGE_ID}::clearbox::update_status`,
        arguments: [tx1.object(comp.suiObjectId), tx1.pure.u8(1)],
      });
      const result1 = await signAndExecute({ transaction: tx1 });
      const digest1 = (result1 as { digest: string }).digest;
      await withRetry(() => suiClient.waitForTransaction({ digest: digest1 }));

      await triggerJudging(id, apiKey, comp.model);

      const tx2 = new Transaction();
      tx2.moveCall({
        target: `${PACKAGE_ID}::clearbox::update_status`,
        arguments: [tx2.object(comp.suiObjectId), tx2.pure.u8(2)],
      });
      const result2 = await signAndExecute({ transaction: tx2 });
      const digest2 = (result2 as { digest: string }).digest;
      await withRetry(() => suiClient.waitForTransaction({ digest: digest2 }));

      await loadCompetition(false);
    } catch (err) {
      setError((err as Error).message);
      await loadCompetition(false);
    } finally {
      setJudging(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex items-center gap-3 text-text-secondary">
          <div className="h-5 w-5 rounded-full border-2 border-cyan/30 border-t-cyan animate-spin" />
          <span className="text-sm font-mono">Loading...</span>
        </div>
      </div>
    );
  }

  if (!comp) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="font-display text-lg font-600 text-rose">Competition not found</p>
      </div>
    );
  }

  const isCompleted = comp.status === 'completed';
  const isJudging = comp.status === 'judging';
  const canAddRepos = comp.status === 'created';
  const canJudge = comp.status === 'created' && comp.repos.length > 0;

  const statusConfig: Record<string, { class: string; label: string }> = {
    created: { class: 'badge-created', label: 'Created' },
    judging: { class: 'badge-judging', label: 'Judging' },
    completed: { class: 'badge-completed', label: 'Completed' },
  };
  const status = statusConfig[comp.status] ?? { class: 'badge-created', label: comp.status };
  const progress = comp.judgingProgress;
  const judgingPercent = progress && progress.totalRepos > 0
    ? Math.min(100, Math.round((progress.completedRepos / progress.totalRepos) * 100))
    : 0;
  const activeRepoIndex = progress
    ? Math.min(progress.completedRepos + (progress.step === 'completed' ? 0 : 1), progress.totalRepos)
    : 0;

  return (
    <div className="animate-fade-in-up mx-auto max-w-3xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-700">{comp.name}</h1>
            <p className="mt-2 text-sm text-text-secondary font-mono">{comp.model}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-mono">
              <a
                href={getSuiExplorerObjectUrl(comp.suiObjectId)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan hover:text-cyan-dim transition-colors"
              >
                Open competition object on Sui Explorer
              </a>
              {isCompleted && comp.results.length > 0 && (
                <button
                  type="button"
                  onClick={() => downloadCompetitionResultsCsv(comp)}
                  className="text-text-secondary hover:text-text transition-colors"
                >
                  Export results as CSV
                </button>
              )}
            </div>
          </div>
          <span className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-mono font-500 ${status.class}`}>
            {status.label}
          </span>
        </div>
      </div>

      {/* Step indicator */}
      <div className="mb-8 flex items-center gap-0">
        <StepBadge step={1} label="Created" done />
        <StepLine done={comp.repos.length > 0} />
        <StepBadge step={2} label="Repos Added" done={comp.repos.length > 0} active={canAddRepos} />
        <StepLine done={isCompleted} />
        <StepBadge step={3} label={isCompleted ? 'Judged' : 'Judge'} done={isCompleted} active={isJudging} />
      </div>

      {/* Criteria */}
      <div className="glass-card mb-6 p-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-text-tertiary">Judging Criteria</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <p className="text-sm text-text-secondary leading-relaxed">{comp.prompt}</p>
      </div>

      {/* Repos section */}
      {!isCompleted && !isJudging && (
        <div className="glass-card mb-6 p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-mono uppercase tracking-wider text-text-tertiary">Repositories</span>
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-mono text-text-tertiary">{comp.repos.length} added</span>
          </div>

          {comp.repos.length > 0 && (
            <div className="mb-4 space-y-2">
              {comp.repos.map((r) => (
                <div key={r} className="flex items-center justify-between rounded-xl border border-border bg-void/50 px-4 py-3">
                  <span className="font-mono text-sm text-text-secondary truncate">{r}</span>
                  <button
                    onClick={() => handleRemoveRepo(r)}
                    className="shrink-0 ml-3 text-xs font-mono text-rose/60 hover:text-rose transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {canAddRepos && (
            <div className="flex gap-3">
              <input
                type="url"
                value={newRepo}
                onChange={(e) => setNewRepo(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="input-dark flex-1"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddRepo())}
              />
              <button
                onClick={handleAddRepo}
                className="shrink-0 rounded-xl border border-border bg-surface-light px-5 py-2 text-sm font-body font-500 text-text-secondary hover:text-text hover:border-border-light transition-all"
              >
                + Add
              </button>
            </div>
          )}
        </div>
      )}

      {/* Judge section */}
      {canJudge && (
        <div className="glass-card mb-6 p-6" style={{ borderColor: 'rgba(0, 229, 255, 0.1)' }}>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-dim">Start Judging</span>
            <div className="h-px flex-1 bg-cyan/10" />
          </div>

          <div className="mb-4">
            <label className="text-xs font-mono text-text-tertiary mb-2 block">Gemini API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your Gemini API key"
              className="input-dark"
            />
            <p className="mt-2 text-xs text-text-tertiary">
              Your API key is used once for this judging session and never stored.
            </p>
          </div>

          <button
            onClick={handleJudge}
            disabled={judging || !apiKey}
            className="btn-glow w-full text-sm"
          >
            {judging ? (
              <span className="flex items-center justify-center gap-3">
                <div className="h-4 w-4 rounded-full border-2 border-void/30 border-t-void animate-spin" />
                Judging in progress...
              </span>
            ) : (
              'Start Judging (signs 2 transactions)'
            )}
          </button>
        </div>
      )}

      {/* Judging in progress */}
      {isJudging && (
        <div className="glass-card mb-6 p-8" style={{ borderColor: 'rgba(0, 229, 255, 0.1)' }}>
          <div className="mb-4 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-cyan/30 border-t-cyan animate-spin" />
            <div>
              <p className="text-sm font-body text-cyan">
                {progress?.message || 'AI judging in progress. Scores are being signed and submitted on-chain...'}
              </p>
              {progress && (
                <p className="mt-1 text-xs font-mono text-text-tertiary">
                  Repo {activeRepoIndex}/{progress.totalRepos}
                  {progress.currentRepo ? ` · ${progress.currentRepo.replace('https://github.com/', '')}` : ''}
                </p>
              )}
            </div>
          </div>
          <div className="score-bar">
            <div
              className="score-bar-fill bg-gradient-to-r from-cyan-dim to-cyan"
              style={{ '--score-width': `${judgingPercent}%` } as React.CSSProperties}
            />
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-xl border border-rose/20 bg-rose-glow px-4 py-3 text-sm text-rose">
          {error}
        </div>
      )}

      {/* Results */}
      {isCompleted && comp.results.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-6">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-dim">Results</span>
            <div className="h-px flex-1 bg-emerald/10" />
          </div>
          <div className="space-y-4">
            {comp.results
              .sort((a, b) => b.overallScore - a.overallScore)
              .map((r, i) => {
                const vr = verifyData?.results.find((v) => v.repoUrl === r.repoUrl);
                const isExpanded = expandedRepo === r.repoUrl;
                return (
                  <div key={r.repoUrl} className="animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                    <ScoreCard
                      repoUrl={r.repoUrl}
                      scores={r.scores}
                      overallScore={r.overallScore}
                      onVerify={() => setExpandedRepo(isExpanded ? null : r.repoUrl)}
                      showVerify={isExpanded}
                      rank={i + 1}
                    />
                    {isExpanded && vr && (
                      <VerifyPanel
                        competitionId={comp.suiObjectId}
                        submissionObjectId={vr.submissionObjectId}
                        txDigest={r.txDigest}
                        promptHash={comp.promptHash}
                        enclavePubkey={comp.enclavePubkey}
                        signature={vr.signature}
                        payloadJson={vr.payloadJson}
                      />
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

function StepBadge({ step, label, done, active }: { step: number; label: string; done?: boolean; active?: boolean }) {
  const style = done
    ? 'bg-cyan text-void'
    : active
    ? 'bg-cyan-glow border border-cyan/30 text-cyan'
    : 'bg-surface border border-border text-text-tertiary';

  return (
    <div className="flex items-center gap-2.5">
      <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-mono font-600 ${style}`}>
        {done ? '\u2713' : step}
      </div>
      <span className={`text-xs font-body ${
        done ? 'text-text-secondary' : active ? 'text-text font-500' : 'text-text-tertiary'
      }`}>
        {label}
      </span>
    </div>
  );
}

function StepLine({ done }: { done?: boolean }) {
  return (
    <div className={`mx-3 h-px flex-1 ${done ? 'bg-cyan/40' : 'bg-border'}`} />
  );
}
