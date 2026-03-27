import { useEffect, useState } from 'react';
import { fetchJson } from '../api.js';
import type { CompetitionSummary } from '../api.js';
import CompetitionCard from '../components/CompetitionCard.js';

export default function CompetitionDirectory() {
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'created' | 'judging' | 'completed'>('all');

  useEffect(() => {
    fetchJson<CompetitionSummary[]>('/competitions')
      .then(setCompetitions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = competitions.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const haystack = `${c.name} ${c.creator} ${c.model}`.toLowerCase();
    const matchesSearch = search.trim() === '' || haystack.includes(search.trim().toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-700">All Competitions</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Browse on-chain competitions and verify AI judging results
        </p>
      </div>

      <div className="mb-6 grid gap-3 md:grid-cols-[minmax(0,1fr),220px]">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by competition, organizer, or model"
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
            <span className="text-sm font-mono">Fetching competitions...</span>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-light">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-tertiary">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="font-display text-lg font-600 text-text-secondary mb-2">No competitions found</p>
          <p className="text-sm text-text-tertiary">Check back later or switch to the organizer view to create one.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c, i) => (
            <div key={c.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 80}ms` }}>
              <CompetitionCard comp={c} linkPrefix="/participant/competition" showCreator />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
