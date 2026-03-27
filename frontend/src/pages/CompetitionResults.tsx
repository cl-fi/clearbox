import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';
import {
  downloadCompetitionResultsCsv,
  getSuiExplorerObjectUrl,
} from '../utils.js';

export default function CompetitionResults() {
  const { id } = useParams<{ id: string }>();
  const [comp, setComp] = useState<CompetitionDetail | null>(null);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
    if (!id || comp?.status !== 'judging') return;

    const timer = window.setInterval(() => {
      void loadCompetition(false);
    }, 3000);

    return () => window.clearInterval(timer);
  }, [id, comp?.status]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex items-center gap-3 text-text-secondary">
          <div className="h-5 w-5 rounded-full border-2 border-cyan/30 border-t-cyan animate-spin" />
          <span className="text-sm font-mono">Loading results...</span>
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

  const statusConfig: Record<string, { class: string; label: string }> = {
    created: { class: 'badge-created', label: 'Created' },
    judging: { class: 'badge-judging', label: 'Judging in Progress' },
    completed: { class: 'badge-completed', label: 'Completed' },
  };
  const status = statusConfig[comp.status] ?? { class: 'badge-created', label: comp.status };

  const truncatedCreator = comp.creator
    ? `${comp.creator.slice(0, 6)}...${comp.creator.slice(-4)}`
    : '';
  const progress = comp.judgingProgress;
  const activeRepoIndex = progress
    ? Math.min(progress.completedRepos + (progress.step === 'completed' ? 0 : 1), progress.totalRepos)
    : 0;

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="font-display text-3xl font-700">{comp.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-mono">
              <a
                href={getSuiExplorerObjectUrl(comp.suiObjectId)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan hover:text-cyan-dim transition-colors"
              >
                Open competition object on Sui Explorer
              </a>
              {comp.status === 'completed' && comp.results.length > 0 && (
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="text-text-secondary">
            Organizer: <span className="font-mono text-cyan-dim">{truncatedCreator}</span>
          </span>
          <span className="text-text-tertiary">&#183;</span>
          <span className="font-mono text-text-secondary">{comp.model}</span>
        </div>
      </div>

      {/* Results */}
      {comp.status === 'completed' && comp.results.length > 0 ? (
        <div>
          {/* Leaderboard header */}
          <div className="flex items-center gap-2 mb-6">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-dim">Leaderboard</span>
            <div className="h-px flex-1 bg-emerald/10" />
            <span className="text-xs font-mono text-text-tertiary">{comp.results.length} submissions</span>
          </div>

          <div className="space-y-4">
            {comp.results
              .sort((a, b) => b.overallScore - a.overallScore)
              .map((r, i) => {
                const vr = verifyData?.results.find((v) => v.repoUrl === r.repoUrl);
                const isExpanded = expandedRepo === r.repoUrl;
                return (
                  <div key={r.repoUrl} className="animate-fade-in-up" style={{ animationDelay: `${i * 120}ms` }}>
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
      ) : (
        <div className="glass-card p-12 text-center">
          {comp.status === 'judging' ? (
            <>
              <div className="mx-auto mb-4 h-8 w-8 rounded-full border-2 border-cyan/30 border-t-cyan animate-spin" />
              <p className="font-display text-lg font-600 text-cyan mb-2">Judging in Progress</p>
              <p className="text-sm text-text-tertiary">
                {progress?.message || 'Refresh the page to check for updates.'}
              </p>
              {progress && (
                <p className="mt-2 text-xs font-mono text-text-tertiary">
                  Repo {activeRepoIndex}/{progress.totalRepos}
                  {progress.currentRepo ? ` · ${progress.currentRepo.replace('https://github.com/', '')}` : ''}
                </p>
              )}
            </>
          ) : (
            <>
              <p className="font-display text-lg font-600 text-text-secondary mb-2">No results yet</p>
              <p className="text-sm text-text-tertiary">This competition hasn't been judged yet.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
