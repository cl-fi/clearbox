import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function Home() {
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
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Competitions</h1>
        <Link
          to="/create"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
        >
          Create Competition
        </Link>
      </div>
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : competitions.length === 0 ? (
        <p className="text-gray-400">No competitions yet. Create one to get started.</p>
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
