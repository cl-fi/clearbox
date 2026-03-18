// frontend/src/pages/CompetitionResults.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchJson } from '../api.js';
import type { CompetitionDetail, VerifyData } from '../api.js';
import ScoreCard from '../components/ScoreCard.js';
import VerifyPanel from '../components/VerifyPanel.js';

export default function CompetitionResults() {
  const { id } = useParams<{ id: string }>();
  const [comp, setComp] = useState<CompetitionDetail | null>(null);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <p className="text-gray-400">Loading...</p>;
  if (!comp) return <p className="text-red-400">Competition not found.</p>;

  const statusLabel = comp.status === 'completed' ? 'Completed'
    : comp.status === 'judging' ? 'Judging in progress...' : 'Created';
  const truncatedCreator = comp.creator
    ? `${comp.creator.slice(0, 6)}...${comp.creator.slice(-4)}`
    : '';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">{comp.name}</h1>
        <p className="mt-1 text-sm text-gray-400">
          Organizer: <span className="text-indigo-400">{truncatedCreator}</span> &middot; Model: {comp.model} &middot; Status: {statusLabel}
        </p>
      </div>
      {comp.status === 'completed' && comp.results.length > 0 ? (
        <div className="space-y-6">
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
      ) : (
        <p className="text-gray-400">
          {comp.status === 'judging' ? 'Judging is in progress. Refresh the page to check for updates.' : 'No results yet.'}
        </p>
      )}
    </div>
  );
}
