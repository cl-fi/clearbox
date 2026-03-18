// frontend/src/layouts/OrganizerLayout.tsx
import { Link, Outlet } from 'react-router-dom';
import { ConnectButton } from '@mysten/dapp-kit';
import WalletGuard from '../components/WalletGuard.js';

export default function OrganizerLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-lg font-bold text-indigo-400">ClearBox</Link>
            <Link to="/organizer" className="text-sm text-gray-300 hover:text-white">My Competitions</Link>
            <Link to="/organizer/create" className="text-sm text-gray-300 hover:text-white">Create</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/participant" className="text-xs text-gray-500 hover:text-gray-300">
              Switch to Participant &rarr;
            </Link>
            <ConnectButton />
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <WalletGuard>
          <Outlet />
        </WalletGuard>
      </main>
    </div>
  );
}
