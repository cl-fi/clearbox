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

  const filtered = competitions.filter((c) => !hideJudging || c.status !== 'judging');

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-700">All Competitions</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Browse on-chain competitions and verify AI judging results
        </p>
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
