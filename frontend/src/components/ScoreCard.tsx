interface Score { criterion: string; score: number; comment: string; }
interface ScoreCardProps {
  repoUrl: string; scores: Score[]; overallScore: number; onVerify: () => void; showVerify: boolean;
}

export default function ScoreCard({ repoUrl, scores, overallScore, onVerify, showVerify }: ScoreCardProps) {
  const repoName = repoUrl.replace('https://github.com/', '');
  return (
    <div className="rounded-lg border border-gray-800 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">
            <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">{repoName}</a>
          </h3>
          <p className="mt-1 text-2xl font-bold text-white">{overallScore}/100</p>
        </div>
        <button onClick={onVerify}
          className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 transition hover:border-indigo-500 hover:text-indigo-400">
          {showVerify ? 'Hide Verification' : 'Verify on Chain'}
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {scores.map((s) => (
          <div key={s.criterion} className="flex items-start gap-4">
            <div className="w-32 shrink-0">
              <div className="text-sm font-medium text-gray-300">{s.criterion}</div>
              <div className="text-lg font-bold text-white">{s.score}</div>
            </div>
            <p className="text-sm text-gray-400">{s.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
