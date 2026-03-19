interface Score { criterion: string; score: number; comment: string; }
interface ScoreCardProps {
  repoUrl: string;
  scores: Score[];
  overallScore: number;
  onVerify: () => void;
  showVerify: boolean;
  rank?: number;
}

export default function ScoreCard({ repoUrl, scores, overallScore, onVerify, showVerify, rank }: ScoreCardProps) {
  const repoName = repoUrl.replace('https://github.com/', '');

  const scoreColor = overallScore >= 80 ? 'text-emerald' :
                     overallScore >= 60 ? 'text-cyan' :
                     overallScore >= 40 ? 'text-amber' : 'text-rose';

  const barColor = overallScore >= 80 ? 'from-emerald-dim to-emerald' :
                   overallScore >= 60 ? 'from-cyan-dim to-cyan' :
                   overallScore >= 40 ? 'from-amber-dim to-amber' : 'from-rose to-rose';

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-6 pb-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            {rank !== undefined && (
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-600 ${
                rank === 1 ? 'bg-amber-glow text-amber' :
                rank === 2 ? 'bg-surface-light text-text-secondary' :
                rank === 3 ? 'bg-amber-glow/50 text-amber-dim' :
                'bg-surface text-text-tertiary'
              }`}>
                {rank}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate">
                <a href={repoUrl} target="_blank" rel="noopener noreferrer"
                  className="font-mono text-sm text-cyan hover:text-cyan-dim transition-colors hover:underline underline-offset-4">
                  {repoName}
                </a>
              </h3>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className={`font-display text-3xl font-800 ${scoreColor}`}>{overallScore}</p>
            <p className="text-xs text-text-tertiary font-mono">/100</p>
          </div>
          <button
            onClick={onVerify}
            className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-mono font-500 transition-all ${
              showVerify
                ? 'border-emerald/30 bg-emerald-glow text-emerald'
                : 'border-border hover:border-cyan/30 text-text-secondary hover:text-cyan hover:bg-cyan-glow'
            }`}
          >
            {showVerify ? 'Verified' : 'Verify'}
          </button>
        </div>
      </div>

      {/* Overall score bar */}
      <div className="mx-6 mb-4">
        <div className="score-bar">
          <div
            className={`score-bar-fill bg-gradient-to-r ${barColor}`}
            style={{ '--score-width': `${overallScore}%` } as React.CSSProperties}
          />
        </div>
      </div>

      {/* Criteria breakdown */}
      <div className="border-t border-border px-6 py-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {scores.map((s) => (
            <div key={s.criterion} className="rounded-xl bg-surface/50 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-text-secondary uppercase tracking-wider">{s.criterion}</span>
                <span className={`font-display text-lg font-700 ${
                  s.score >= 80 ? 'text-emerald' : s.score >= 60 ? 'text-cyan' : s.score >= 40 ? 'text-amber' : 'text-rose'
                }`}>{s.score}</span>
              </div>
              <div className="score-bar mb-2">
                <div
                  className={`score-bar-fill bg-gradient-to-r ${
                    s.score >= 80 ? 'from-emerald-dim to-emerald' :
                    s.score >= 60 ? 'from-cyan-dim to-cyan' :
                    s.score >= 40 ? 'from-amber-dim to-amber' : 'from-rose to-rose'
                  }`}
                  style={{ '--score-width': `${s.score}%` } as React.CSSProperties}
                />
              </div>
              <p className="text-xs text-text-tertiary leading-relaxed line-clamp-3">{s.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
