interface RepoInputProps {
  repos: string[];
  onChange: (repos: string[]) => void;
}

export default function RepoInput({ repos, onChange }: RepoInputProps) {
  const updateRepo = (index: number, value: string) => {
    const updated = [...repos];
    updated[index] = value;
    onChange(updated);
  };
  const addRepo = () => onChange([...repos, '']);
  const removeRepo = (index: number) => {
    onChange(repos.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-300">GitHub Repository URLs</label>
      {repos.map((repo, i) => (
        <div key={i} className="flex gap-2">
          <input
            type="url"
            value={repo}
            onChange={(e) => updateRepo(i, e.target.value)}
            placeholder="https://github.com/owner/repo"
            className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
          />
          {repos.length > 1 && (
            <button type="button" onClick={() => removeRepo(i)}
              className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-400 hover:text-red-400">
              Remove
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={addRepo} className="text-sm text-indigo-400 hover:text-indigo-300">
        + Add another repo
      </button>
    </div>
  );
}
