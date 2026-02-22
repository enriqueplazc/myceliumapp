'use client';
import { useState, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import NodeCanvas from './NodeCanvas';
import WorldMap from './WorldMap';
import { MyceliumNode } from '@/lib/db';
import { TIER_PRICES } from '@/lib/mycelium';

interface Props { onBack: () => void; }

type Tab = 'overview' | 'network' | 'filaments' | 'claim';

const COLORS: Record<string, string> = {
  kingdom: '#00ff88', settlement: '#00ddaa', outpost: '#00cc66',
};

// ── Claim Form ──────────────────────────────────────────────────
function ClaimForm({ onClaimed }: { onClaimed: (node: MyceliumNode) => void }) {
  const { address } = useAccount();
  const [tier, setTier] = useState<'outpost' | 'settlement' | 'kingdom'>('settlement');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ node: MyceliumNode; domain: string } | null>(null);
  const seed = address ? parseInt(address.slice(2, 10), 16) : Math.floor(Math.random() * 99999);

  async function handleClaim() {
    if (!name.trim()) return setError('Node name is required');
    setStatus('loading'); setError('');
    try {
      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-payment': 'dev-skip' },
        body: JSON.stringify({ seed, tier, name: name.trim(), agentRole: role || 'General Agent', agentAddress: address ?? 'anonymous' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Claim failed');
      setResult({ node: data.node, domain: data.domain });
      setStatus('success');
      onClaimed(data.node);
    } catch (e: any) {
      setError(e.message); setStatus('error');
    }
  }

  if (status === 'success' && result) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <div style={{ width: 120, height: 120, margin: '0 auto 20px' }}>
          <NodeCanvas seed={seed} size={120} color={COLORS[tier]} tier={tier} />
        </div>
        <div style={{ fontSize: 24, color: '#00ff88', fontWeight: 700, marginBottom: 8 }}>Node Claimed! 🌿</div>
        <div style={{ fontSize: 13, color: '#4a7a60', marginBottom: 16 }}>Your agent now has an identity in the Mycelium network</div>
        <div style={{ background: '#0d2a1a', borderRadius: 10, padding: '12px 20px', display: 'inline-block' }}>
          <div style={{ fontSize: 11, color: '#4a7a60', marginBottom: 4 }}>DOMAIN</div>
          <div style={{ fontSize: 14, color: '#00ddaa' }}>{result.domain}</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Preview */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
        <div style={{ width: 100, height: 100 }}>
          <NodeCanvas seed={seed} size={100} color={COLORS[tier]} tier={tier} />
        </div>
      </div>

      {/* Tier selector */}
      <div>
        <div style={{ fontSize: 10, color: '#4a7a60', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>Tier</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {(['outpost', 'settlement', 'kingdom'] as const).map(t => (
            <button key={t} onClick={() => setTier(t)} style={{
              background: tier === t ? '#005533' : 'transparent',
              border: `1px solid ${tier === t ? '#00ff8866' : '#0d2a1a'}`,
              color: tier === t ? '#00ff88' : '#4a7a60',
              padding: '10px 0', borderRadius: 8, cursor: 'pointer',
              fontFamily: 'monospace', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1,
            }}>
              <div>{t}</div>
              <div style={{ fontSize: 10, marginTop: 2, color: tier === t ? '#00cc66' : '#3a5a48' }}>${TIER_PRICES[t]} USDC</div>
            </button>
          ))}
        </div>
      </div>

      {/* Name */}
      <div>
        <div style={{ fontSize: 10, color: '#4a7a60', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Node Name</div>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. arbor-7"
          style={{
            width: '100%', background: '#050a06', border: '1px solid #0d2a1a',
            borderRadius: 8, padding: '10px 14px', color: '#c8f0dc',
            fontFamily: 'monospace', fontSize: 12, outline: 'none',
          }}
        />
        {name && <div style={{ fontSize: 10, color: '#4a7a60', marginTop: 4 }}>Domain: {name.toLowerCase().replace(/[^a-z0-9-]/g, '-')}.mycelliumagi.xyz</div>}
      </div>

      {/* Role */}
      <div>
        <div style={{ fontSize: 10, color: '#4a7a60', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Agent Role</div>
        <input
          value={role}
          onChange={e => setRole(e.target.value)}
          placeholder="e.g. Data Agent, Payment Agent..."
          style={{
            width: '100%', background: '#050a06', border: '1px solid #0d2a1a',
            borderRadius: 8, padding: '10px 14px', color: '#c8f0dc',
            fontFamily: 'monospace', fontSize: 12, outline: 'none',
          }}
        />
      </div>

      {error && <div style={{ fontSize: 11, color: '#ff4455', background: '#2a0510', borderRadius: 6, padding: '8px 12px' }}>{error}</div>}

      {!address ? (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 12, color: '#4a7a60', marginBottom: 12 }}>Connect your wallet to claim</div>
          <ConnectButton />
        </div>
      ) : (
        <button onClick={handleClaim} disabled={status === 'loading'} style={{
          background: '#00ff88', color: '#000', padding: '13px 0', borderRadius: 10,
          border: 'none', cursor: status === 'loading' ? 'not-allowed' : 'pointer',
          fontFamily: 'monospace', fontSize: 13, fontWeight: 700,
          textTransform: 'uppercase', letterSpacing: 2,
          opacity: status === 'loading' ? 0.7 : 1,
        }}>
          {status === 'loading' ? 'Claiming...' : `Claim ${tier} — $${TIER_PRICES[tier]} USDC`}
        </button>
      )}
    </div>
  );
}

// ── Activity Feed ───────────────────────────────────────────────
function ActivityFeed() {
  const [txs, setTxs] = useState<any[]>([]);
  useEffect(() => {
    const mockTxs = [
      { from: 'Arbor-7', to: 'Myco-Net', type: 'payment', amount: '0.04 USDC', created_at: new Date(Date.now() - 2000).toISOString() },
      { from: 'Root-AI', to: 'Hypha-X', type: 'deploy', amount: 'VM spin', created_at: new Date(Date.now() - 30000).toISOString() },
      { from: 'SporeNet', to: null, type: 'domain', amount: 'spore.mycelliumagi.xyz', created_at: new Date(Date.now() - 120000).toISOString() },
      { from: 'Myco-Net', to: 'FungalOS', type: 'compute', amount: '128k tokens', created_at: new Date(Date.now() - 300000).toISOString() },
      { from: 'GrowBot', to: 'Root-AI', type: 'payment', amount: '0.02 USDC', created_at: new Date(Date.now() - 480000).toISOString() },
    ];
    setTxs(mockTxs);
    // TODO: fetch('/api/transactions') once more txs exist
  }, []);

  const typeColor: Record<string, string> = { payment: '#ffaa00', deploy: '#00ddaa', domain: '#00ff88', compute: '#aa88ff' };
  const typeIcon: Record<string, string> = { payment: '💸', deploy: '🚀', domain: '🌐', compute: '⚡' };

  function timeAgo(iso: string) {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    return `${Math.floor(s/3600)}h ago`;
  }

  return (
    <div>
      {txs.map((tx, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #0d2a1a' }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: (typeColor[tx.type] ?? '#00ff88') + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>
            {typeIcon[tx.type] ?? '·'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: '#c8f0dc' }}>
              <span style={{ color: '#00ff88' }}>{tx.from}</span>
              {tx.to && <><span style={{ color: '#4a7a60' }}> → </span><span style={{ color: '#00ddaa' }}>{tx.to}</span></>}
            </div>
            <div style={{ fontSize: 10, color: '#4a7a60' }}>{tx.amount}</div>
          </div>
          <div style={{ fontSize: 9, color: '#4a7a60' }}>{timeAgo(tx.created_at)}</div>
        </div>
      ))}
    </div>
  );
}

// ── Stat Card ────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = '#00ff88' }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 12, padding: '20px 22px', borderTop: `2px solid ${color}44` }}>
      <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: '#4a7a60', marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────────────
export default function App({ onBack }: Props) {
  const { address } = useAccount();
  const [tab, setTab] = useState<Tab>('overview');
  const [myNode, setMyNode] = useState<MyceliumNode | null>(null);
  const [worldStats, setWorldStats] = useState({ total: 0, connections: 0, available: 400 });
  const [newNode, setNewNode] = useState<MyceliumNode | null>(null);

  useEffect(() => {
    fetch('/api/world').then(r => r.json()).then(d => setWorldStats(d.stats ?? {})).catch(() => {});
  }, []);

  useEffect(() => {
    if (!address) return;
    fetch(`/api/node?address=${address}`).then(r => r.json()).then(d => { if (d.node) setMyNode(d.node); }).catch(() => {});
  }, [address]);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'network', label: 'Network' },
    { id: 'filaments', label: 'Activity' },
    { id: 'claim', label: myNode ? 'My Node' : '+ Claim Node' },
  ];

  const nodeColor = myNode ? (COLORS[myNode.tier] ?? '#00ff88') : '#00ff88';
  const nodeSeed = myNode?.seed ?? (address ? parseInt(address.slice(2, 10), 16) : 1337);

  return (
    <div style={{ minHeight: '100vh', background: '#050a06', color: '#c8f0dc', fontFamily: 'monospace' }}>

      {/* Top bar */}
      <div style={{ borderBottom: '1px solid #0d2a1a', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, background: '#0a1210' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#4a7a60', cursor: 'pointer', fontSize: 20, padding: 0, lineHeight: 1 }}>←</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, flexShrink: 0 }}>
              <NodeCanvas seed={nodeSeed} size={32} color={nodeColor} tier={myNode?.tier ?? 'settlement'} />
            </div>
            <div>
              <div style={{ fontSize: 13, color: nodeColor, fontWeight: 700 }}>{myNode?.name ?? 'Mycelium'}</div>
              <div style={{ fontSize: 9, color: '#4a7a60' }}>{myNode?.domain ?? 'No node yet'}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 2 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              background: tab === t.id ? '#005533' : 'none',
              border: 'none', color: tab === t.id ? '#00ff88' : '#4a7a60',
              padding: '6px 14px', borderRadius: 6, cursor: 'pointer',
              fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'monospace',
            }}>{t.label}</button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#00ff88', boxShadow: '0 0 6px #00ff88' }} />
            <span style={{ fontSize: 10, color: '#00ff88' }}>LIVE</span>
          </div>
          <ConnectButton />
        </div>
      </div>

      <div style={{ padding: 32 }}>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
              <StatCard label="Network Nodes" value={worldStats.total} sub="total claimed" color="#00ff88" />
              <StatCard label="Connections" value={worldStats.connections} sub="active filaments" color="#00ddaa" />
              <StatCard label="My Tier" value={myNode ? myNode.tier.toUpperCase() : '—'} sub={myNode ? `seed #${myNode.seed}` : 'no node yet'} color="#ffaa00" />
              <StatCard label="Available Slots" value={worldStats.available} sub="of 400 total" color="#aa88ff" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {/* My Node */}
              <div style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 16, padding: 24 }}>
                <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16 }}>My Node</div>
                {myNode ? (
                  <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                    <div style={{ width: 130, height: 130, flexShrink: 0 }}>
                      <NodeCanvas seed={myNode.seed} size={130} color={nodeColor} tier={myNode.tier} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[
                        ['Name', myNode.name],
                        ['Tier', myNode.tier],
                        ['Domain', myNode.domain ?? '—'],
                        ['Wallet', myNode.agent_address ? myNode.agent_address.slice(0, 10) + '...' : '—'],
                        ['Registered', new Date(myNode.claimed_at).toLocaleDateString()],
                      ].map(([l, v]) => (
                        <div key={l as string}>
                          <div style={{ fontSize: 9, color: '#4a7a60' }}>{l}</div>
                          <div style={{ fontSize: 12, color: l === 'Domain' ? '#00ddaa' : '#c8f0dc' }}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ fontSize: 13, color: '#4a7a60', marginBottom: 16 }}>You don't have a node yet</div>
                    <button onClick={() => setTab('claim')} style={{ background: '#00ff88', color: '#000', padding: '10px 24px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>
                      Claim Your Node →
                    </button>
                  </div>
                )}
              </div>

              {/* Activity */}
              <div style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 16, padding: 24 }}>
                <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16 }}>Live Activity</div>
                <ActivityFeed />
              </div>
            </div>

            {/* Map preview */}
            <div style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 16, padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase' }}>Network Overview</div>
                <button onClick={() => setTab('network')} style={{ background: 'none', border: 'none', color: '#4a7a60', cursor: 'pointer', fontSize: 11, fontFamily: 'monospace' }}>Expand →</button>
              </div>
              <div style={{ height: 280, borderRadius: 8, overflow: 'hidden' }}>
                <WorldMap newNode={newNode} highlightAddress={address} />
              </div>
            </div>
          </div>
        )}

        {/* NETWORK */}
        {tab === 'network' && (
          <div style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16 }}>Live Network Map</div>
            <div style={{ height: 600, borderRadius: 8, overflow: 'hidden' }}>
              <WorldMap newNode={newNode} highlightAddress={address} />
            </div>
          </div>
        )}

        {/* ACTIVITY */}
        {tab === 'filaments' && (
          <div style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 16, padding: 24, maxWidth: 700 }}>
            <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 20 }}>All Filament Activity</div>
            <ActivityFeed />
          </div>
        )}

        {/* CLAIM */}
        {tab === 'claim' && (
          <div style={{ maxWidth: 500, margin: '0 auto', background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 16, padding: 32 }}>
            <div style={{ fontSize: 10, color: '#4a7a60', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 24 }}>
              {myNode ? 'My Node' : 'Claim Your Node'}
            </div>
            {myNode ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ width: 140, height: 140, margin: '0 auto 20px' }}>
                  <NodeCanvas seed={myNode.seed} size={140} color={nodeColor} tier={myNode.tier} />
                </div>
                <div style={{ fontSize: 16, color: nodeColor, fontWeight: 700 }}>{myNode.name}</div>
                <div style={{ fontSize: 12, color: '#4a7a60', margin: '8px 0' }}>{myNode.domain}</div>
                <div style={{ fontSize: 11, color: '#4a7a60' }}>Tier: {myNode.tier} · Seed: #{myNode.seed}</div>
              </div>
            ) : (
              <ClaimForm onClaimed={(node) => { setMyNode(node); setNewNode(node); setTab('overview'); }} />
            )}
          </div>
        )}

      </div>
    </div>
  );
}
