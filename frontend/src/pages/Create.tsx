import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchJson } from '../api.js';
import RepoInput from '../components/RepoInput.js';

export default function Create() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [repos, setRepos] = useState(['']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const validRepos = repos.filter((r) => r.trim());
      if (validRepos.length === 0) throw new Error('Add at least one repository URL');
      const created = await fetchJson<{ id: string }>('/competitions', {
        method: 'POST',
        body: JSON.stringify({ name, prompt, model, repos: validRepos }),
      });
      await fetchJson(`/competitions/${created.id}/judge`, { method: 'POST' });
      navigate(`/competition/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-8 text-2xl font-bold">Create Competition</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-300">Competition Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Changsha Hackathon 2026" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300">Judging Criteria Prompt</label>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} required rows={6}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
            placeholder="Score each project on: Innovation (0-100), Technical Complexity (0-100), Presentation Quality (0-100)" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300">AI Model</label>
          <select value={model} onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none">
            <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
            <option disabled value="claude-sonnet-4-6">Claude Sonnet 4.6 (coming soon)</option>
          </select>
        </div>
        <RepoInput repos={repos} onChange={setRepos} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50">
          {loading ? 'Creating & Judging...' : 'Create & Start Judging'}
        </button>
      </form>
    </div>
  );
}
