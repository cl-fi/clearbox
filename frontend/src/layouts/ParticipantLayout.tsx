import { Link, Outlet } from 'react-router-dom';

export default function ParticipantLayout() {
  return (
    <div className="noise-overlay min-h-screen bg-void text-text">
      <nav className="sticky top-0 z-50 border-b border-border bg-void/80 backdrop-blur-xl px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="font-display text-xl font-700">
              Clear<span className="text-gradient-cyan">Box</span>
            </Link>
            <Link
              to="/participant"
              className="rounded-lg bg-surface-light px-4 py-2 text-sm font-body font-500 text-text"
            >
              Browse Competitions
            </Link>
          </div>
          <Link
            to="/organizer"
            className="text-xs font-mono text-text-tertiary hover:text-cyan transition-colors"
          >
            Organizer View &rarr;
          </Link>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
