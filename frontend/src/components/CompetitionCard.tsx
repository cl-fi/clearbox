import { Link } from 'react-router-dom';
import type { CompetitionSummary } from '../api.js';

const statusColors: Record<string, string> = {
  created: 'bg-yellow-900 text-yellow-200',
  judging: 'bg-blue-900 text-blue-200',
  completed: 'bg-green-900 text-green-200',
};

export default function CompetitionCard({ comp }: { comp: CompetitionSummary }) {
  return (
    <Link
      to={`/competition/${comp.id}`}
      className="block rounded-lg border border-gray-800 p-5 transition hover:border-gray-600"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{comp.name}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[comp.status] ?? 'bg-gray-800 text-gray-300'}`}>
          {comp.status}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-400">
        {comp.model} &middot; {comp.repoCount} submissions
      </p>
    </Link>
  );
}
