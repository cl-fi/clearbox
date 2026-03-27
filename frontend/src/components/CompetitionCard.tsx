import { Link } from 'react-router-dom';
import type { CompetitionSummary } from '../api.js';

const statusConfig: Record<string, { class: string; label: string }> = {
  created: { class: 'badge-created', label: 'Created' },
  judging: { class: 'badge-judging', label: 'Judging' },
  completed: { class: 'badge-completed', label: 'Completed' },
};

interface CompetitionCardProps {
  comp: CompetitionSummary;
  linkPrefix: string;
  showCreator?: boolean;
}

export default function CompetitionCard({ comp, linkPrefix, showCreator }: CompetitionCardProps) {
  const truncatedCreator = comp.creator
    ? `${comp.creator.slice(0, 6)}...${comp.creator.slice(-4)}`
    : '';
  const status = statusConfig[comp.status] ?? { class: 'badge-created', label: comp.status };

  return (
    <Link
      to={`${linkPrefix}/${comp.id}`}
      className="group glass-card block p-6 transition-all"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-600 text-text group-hover:text-cyan transition-colors truncate">
            {comp.name}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-secondary">
            {showCreator && truncatedCreator && (
              <span className="font-mono text-xs text-cyan-dim">{truncatedCreator}</span>
            )}
            <span className="font-mono text-xs">{comp.model}</span>
            <span className="text-text-tertiary">&#183;</span>
            <span>{comp.repoCount} {comp.repoCount === 1 ? 'submission' : 'submissions'}</span>
          </div>
          {comp.status === 'judging' && comp.judgingMessage && (
            <p className="mt-3 text-xs font-mono text-cyan-dim">
              {comp.judgingMessage}
            </p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-mono font-500 ${status.class}`}>
          {status.label}
        </span>
      </div>

      {/* Hover arrow indicator */}
      <div className="mt-4 flex items-center gap-2 text-xs text-text-tertiary group-hover:text-text-secondary transition-colors">
        <span>{comp.status === 'completed' ? 'View results' : 'Manage'}</span>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
          className="transition-transform group-hover:translate-x-1">
          <path d="M3 8h10m0 0L9 4m4 4L9 12" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </Link>
  );
}
