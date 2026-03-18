// frontend/src/pages/CompetitionDirectory.tsx
import { useEffect, useState } from 'react';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function CompetitionDirectory() {
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [hideJudging, setHideJudging] = useState(true);

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then(setCompetitions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">All Competitions</h1>
      <label className="mb-4 flex items-center gap-2 text-sm text-gray-400">
        <input type="checkbox" checked={hideJudging} onChange={(e) => setHideJudging(e.target.checked)}
          className="rounded border-gray-600 bg-gray-800" />
        Hide stuck "judging" competitions
      </label>
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : competitions.filter((c) => !hideJudging || c.status !== 'judging').length === 0 ? (
        <p className="text-gray-400">No competitions yet.</p>
      ) : (
        <div className="space-y-4">
          {competitions
            .filter((c) => !hideJudging || c.status !== 'judging')
            .map((c) => (
              <CompetitionCard key={c.id} comp={c} linkPrefix="/participant/competition" showCreator />
            ))}
        </div>
      )}
    </div>
  );
}
