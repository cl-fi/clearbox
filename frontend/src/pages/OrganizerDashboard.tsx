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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'created' | 'judging' | 'completed'>('all');

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then((all) => {
        const mine = all.filter((c) => c.creator === account?.address);
        setCompetitions(mine);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [account?.address]);

  const filtered = competitions.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const haystack = `${c.name} ${c.model}`.toLowerCase();
    const matchesSearch = search.trim() === '' || haystack.includes(search.trim().toLowerCase());
    return matchesStatus && matchesSearch;
  });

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

      <div className="mb-6 grid gap-3 md:grid-cols-[minmax(0,1fr),220px]">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by competition or model"
          className="input-dark"
        />
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="input-dark appearance-none cursor-pointer pr-10"
          >
            <option value="all">All statuses</option>
            <option value="created">Created</option>
            <option value="judging">Judging</option>
            <option value="completed">Completed</option>
          </select>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-tertiary">
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {!loading && (
        <p className="mb-6 text-xs font-mono text-text-tertiary">
          Showing {filtered.length} of {competitions.length} competitions
        </p>
      )}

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
