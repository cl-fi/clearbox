import { Link, Outlet, useLocation } from 'react-router-dom';
import { ConnectButton } from '@mysten/dapp-kit';
import WalletGuard from '../components/WalletGuard.js';

export default function OrganizerLayout() {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="noise-overlay min-h-screen bg-void text-text">
      <nav className="sticky top-0 z-50 border-b border-border bg-void/80 backdrop-blur-xl px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="font-display text-xl font-700">
              Clear<span className="text-gradient-cyan">Box</span>
            </Link>
            <div className="flex items-center gap-1">
              <Link
                to="/organizer"
                className={`rounded-lg px-4 py-2 text-sm font-body font-500 transition-colors ${
                  isActive('/organizer')
                    ? 'bg-surface-light text-text'
                    : 'text-text-secondary hover:text-text hover:bg-surface'
                }`}
              >
                My Competitions
              </Link>
              <Link
                to="/organizer/create"
                className={`rounded-lg px-4 py-2 text-sm font-body font-500 transition-colors ${
                  isActive('/organizer/create')
                    ? 'bg-surface-light text-text'
                    : 'text-text-secondary hover:text-text hover:bg-surface'
                }`}
              >
                Create
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/participant"
              className="text-xs font-mono text-text-tertiary hover:text-cyan transition-colors"
            >
              Participant View &rarr;
            </Link>
            <ConnectButton />
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-6 py-10">
        <WalletGuard>
          <Outlet />
        </WalletGuard>
      </main>
    </div>
  );
}
