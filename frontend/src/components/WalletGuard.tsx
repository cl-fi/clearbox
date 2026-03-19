import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

export default function WalletGuard({ children }: { children: React.ReactNode }) {
  const account = useCurrentAccount();

  if (!account) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <div className="glass-card mx-auto max-w-md p-12 text-center">
          {/* Shield icon */}
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-glow border border-cyan/20">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-cyan">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
          </div>
          <h2 className="font-display text-2xl font-700 mb-3">Connect Your Wallet</h2>
          <p className="text-text-secondary text-sm leading-relaxed mb-8">
            The organizer view requires a Sui wallet to sign transactions and create competitions on-chain.
          </p>
          <ConnectButton />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
