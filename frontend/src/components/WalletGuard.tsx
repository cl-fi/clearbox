// frontend/src/components/WalletGuard.tsx
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

export default function WalletGuard({ children }: { children: React.ReactNode }) {
  const account = useCurrentAccount();

  if (!account) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <h2 className="mb-4 text-xl font-semibold text-gray-100">Connect Your Wallet</h2>
        <p className="mb-6 text-sm text-gray-400">
          You need to connect a Sui wallet to access the organizer view.
        </p>
        <ConnectButton />
      </div>
    );
  }

  return <>{children}</>;
}
