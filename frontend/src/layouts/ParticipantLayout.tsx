// frontend/src/layouts/ParticipantLayout.tsx
import { Link, Outlet } from 'react-router-dom';

export default function ParticipantLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-lg font-bold text-indigo-400">ClearBox</Link>
            <Link to="/participant" className="text-sm text-gray-300 hover:text-white">Browse Competitions</Link>
          </div>
          <Link to="/organizer" className="text-xs text-gray-500 hover:text-gray-300">
            Switch to Organizer &rarr;
          </Link>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
