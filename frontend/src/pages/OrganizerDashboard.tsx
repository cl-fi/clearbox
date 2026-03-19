import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function OrganizerDashboard() {
  const account = useCurrentAccount();
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [hideJudging, setHideJudging] = useState(true);

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then((all) => {
        const mine = all.filter((c) => c.creator === account?.address);
        setCompetitions(mine);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [account?.address]);

  const filtered = competitions.filter((c) => !hideJudging || c.status !== 'judging');

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-700">My Competitions</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage your on-chain judging competitions
          </p>
        </div>
        <Link
          to="/organizer/create"
          className="btn-glow text-sm"
        >
          + New Competition
        </Link>
      </div>

      {/* Filter */}
      <label className="mb-6 flex items-center gap-3 text-sm text-text-secondary cursor-pointer group">
        <div className="relative">
          <input
            type="checkbox"
            checked={hideJudging}
            onChange={(e) => setHideJudging(e.target.checked)}
            className="peer sr-only"
          />
          <div className="h-5 w-5 rounded-md border border-border bg-surface transition-colors peer-checked:border-cyan/30 peer-checked:bg-cyan-glow" />
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
            className="absolute left-1 top-1 text-cyan opacity-0 peer-checked:opacity-100 transition-opacity">
            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <span className="group-hover:text-text transition-colors">
          Hide stuck "judging" competitions
        </span>
      </label>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="flex items-center gap-3 text-text-secondary">
            <div className="h-5 w-5 rounded-full border-2 border-cyan/30 border-t-cyan animate-spin" />
            <span className="text-sm font-mono">Loading competitions...</span>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-light">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-tertiary">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <p className="font-display text-lg font-600 text-text-secondary mb-2">No competitions yet</p>
          <p className="text-sm text-text-tertiary mb-6">Create your first competition to get started with transparent AI judging.</p>
          <Link to="/organizer/create" className="btn-glow inline-block text-sm">
            Create Competition
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c, i) => (
            <div key={c.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 80}ms` }}>
              <CompetitionCard comp={c} linkPrefix="/organizer/competition" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
