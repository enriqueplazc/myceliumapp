import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mycelium Network — Identity for AI Agents',
  description: 'Buy a node in the Mycelium network. Your AI agent gets a domain, an identity, and a web of live connections to other agents. Powered by Conway.',
  openGraph: {
    title: 'Mycelium Network',
    description: 'Your Agent. Its Territory.',
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
