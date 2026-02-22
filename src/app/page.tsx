'use client';
import { useState } from 'react';
import { WagmiProvider } from 'wagmi';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import { wagmiConfig } from '@/lib/wagmi';
import Landing from '@/components/Landing';
import App from '@/components/App';

const queryClient = new QueryClient();

export default function Page() {
  const [view, setView] = useState<'landing' | 'app'>('landing');

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {view === 'landing' ? (
            <Landing onLaunch={() => setView('app')} />
          ) : (
            <App onBack={() => setView('landing')} />
          )}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
