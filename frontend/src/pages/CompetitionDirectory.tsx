// frontend/src/pages/CompetitionDirectory.tsx
import { useEffect, useState } from 'react';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function CompetitionDirectory() {
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then(setCompetitions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">All Competitions</h1>
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : competitions.length === 0 ? (
        <p className="text-gray-400">No competitions yet.</p>
      ) : (
        <div className="space-y-4">
          {competitions.map((c) => (
            <CompetitionCard key={c.id} comp={c} linkPrefix="/participant/competition" showCreator />
          ))}
        </div>
      )}
    </div>
  );
}
