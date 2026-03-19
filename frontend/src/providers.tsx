import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SuiClientProvider, WalletProvider } from '@mysten/dapp-kit';
import { JsonRpcHTTPTransport } from '@mysten/sui/jsonRpc';
import '@mysten/dapp-kit/dist/index.css';

const queryClient = new QueryClient();

const SUI_TESTNET_URL = 'https://fullnode.testnet.sui.io:443';
const MAX_RETRIES = 4;
const BASE_DELAY = 800;

/**
 * Custom fetch wrapper that retries on transient HTTP errors (502/503/504).
 * The Sui testnet fullnode intermittently returns 502 during transaction building.
 */
const retryFetch: typeof fetch = async (input, init) => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(input, init);
    if (res.ok || (res.status < 500 && res.status !== 429) || attempt === MAX_RETRIES) {
      return res;
    }
    const delay = BASE_DELAY * 2 ** (attempt - 1);
    console.warn(`Sui RPC ${res.status}, retry ${attempt}/${MAX_RETRIES} in ${delay}ms`);
    await new Promise((r) => setTimeout(r, delay));
  }
  // Unreachable, but TypeScript needs it
  return fetch(input, init);
};

const transport = new JsonRpcHTTPTransport({
  url: SUI_TESTNET_URL,
  fetch: retryFetch,
});

const networks = {
  testnet: { transport, network: 'testnet' as const },
};

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SuiClientProvider networks={networks} defaultNetwork="testnet">
        <WalletProvider autoConnect>
          {children}
        </WalletProvider>
      </SuiClientProvider>
    </QueryClientProvider>
  );
}
