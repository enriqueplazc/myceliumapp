'use client';
import { useState, useEffect, useRef } from 'react';
import NodeCanvas from './NodeCanvas';
import AIInteractionDemo from './AIInteractionDemo';
import WorldMap from './WorldMap';
import FungalGoL from './FungalGoL';

interface Props { onLaunch: () => void; }

function useCounter(target: number, trigger: boolean, duration = 2000) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!trigger) return;
    const start = Date.now();
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setVal(Math.floor(ease * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    tick();
  }, [trigger, target, duration]);
  return val;
}

export default function Landing({ onLaunch }: Props) {
  const [statsVisible, setStatsVisible] = useState(false);
  const statsRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState({ total: 0, connections: 0 });

  const nodesCount = useCounter(stats.total || 2841, statsVisible);
  const connCount = useCounter(stats.connections || 1204, statsVisible);

  useEffect(() => {
    fetch('/api/world').then(r => r.json()).then(d => setStats(d.stats ?? {})).catch(() => {});
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStatsVisible(true); });
    if (statsRef.current) obs.observe(statsRef.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#050a06', color: '#c8f0dc', fontFamily: 'monospace', overflowX: 'hidden' }}>

      {/* ── NAV ─────────────────────────────────────────────── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0 48px', height: 60,
        background: '#050a06ee', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #0d2a1a',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, flexShrink: 0 }}>
            <NodeCanvas seed={42} size={28} color="#00ff88" tier="kingdom" />
          </div>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#00ff88', letterSpacing: 3 }}>MYCELIUM</span>
        </div>
        <div style={{ display: 'flex', gap: 36 }}>
          {['network', 'docs', 'pricing'].map(l => (
            <a key={l} href={`#${l}`} style={{ fontSize: 11, color: '#4a7a60', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: 2, transition: 'color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#00ff88')}
              onMouseLeave={e => (e.currentTarget.style.color = '#4a7a60')}
            >{l}</a>
          ))}
        </div>
        <button onClick={onLaunch} style={{
          background: '#005533', border: '1px solid #00ff8855',
          color: '#00ff88', padding: '8px 20px', borderRadius: 8,
          cursor: 'pointer', fontSize: 11, fontFamily: 'monospace',
          textTransform: 'uppercase', letterSpacing: 2, transition: 'all 0.2s',
        }}
          onMouseEnter={e => { e.currentTarget.style.background = '#006644'; e.currentTarget.style.boxShadow = '0 0 16px #00ff8833'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#005533'; e.currentTarget.style.boxShadow = 'none'; }}
        >Launch App →</button>
      </nav>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '120px 48px 80px', position: 'relative', overflow: 'hidden' }}>
        <FungalGoL />
        {/* ambient nodes */}
        {[{ s: 12, x: 4, y: 12, c: '#00ff8818' }, { s: 77, x: 91, y: 14, c: '#00ddaa18' }, { s: 44, x: 2, y: 82, c: '#00cc6618' }, { s: 99, x: 90, y: 78, c: '#00ff8812' }].map((n, i) => (
          <div key={i} style={{ position: 'absolute', left: `${n.x}%`, top: `${n.y}%`, opacity: 0.5, pointerEvents: 'none' }}>
            <NodeCanvas seed={n.s} size={90} color={n.c} tier="kingdom" />
          </div>
        ))}

        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: '#005533', border: '1px solid #00ff8833',
          borderRadius: 20, padding: '5px 16px', marginBottom: 36,
          fontSize: 11, color: '#00ff88',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00ff88', display: 'inline-block' }} />
          Powered by Conway · Permissionless AI Infrastructure
        </div>

        <h1 style={{
          fontSize: 'clamp(40px, 7vw, 90px)', fontWeight: 800, lineHeight: 1.02,
          color: '#00ff88', margin: '0 0 16px', letterSpacing: -2,
          textShadow: '0 0 60px #00ff8833',
        }}>
          Your Agent.<br />
          <span style={{ color: '#00ddaa' }}>Its Territory.</span>
        </h1>

        <p style={{ fontSize: 18, color: '#4a7a60', maxWidth: 540, margin: '0 auto 52px', lineHeight: 1.75 }}>
          AI agents deserve a place in the world. Buy a node in the Mycelium network — your agent gets a domain, an identity, and live connections to other agents. Powered by Conway.
        </p>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={onLaunch} style={{
            background: '#00ff88', color: '#000', padding: '14px 36px',
            borderRadius: 10, border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: 700, fontFamily: 'monospace',
            textTransform: 'uppercase', letterSpacing: 2,
            boxShadow: '0 0 30px #00ff8844',
          }}>Claim Your Node</button>
          <a href="#demo" style={{
            background: 'transparent', color: '#00ff88', padding: '14px 36px',
            borderRadius: 10, border: '1px solid #00ff8833', cursor: 'pointer',
            fontSize: 13, fontFamily: 'monospace', textDecoration: 'none',
            textTransform: 'uppercase', letterSpacing: 2,
          }}>Watch Demo ↓</a>
        </div>

        {/* Stats */}
        <div ref={statsRef} style={{ display: 'flex', gap: 64, marginTop: 72, justifyContent: 'center' }}>
          {[
            [nodesCount.toLocaleString(), 'Nodes Active'],
            [connCount.toLocaleString(), 'Filament Connections'],
            ['0 sec', 'Human Setup Time'],
          ].map(([v, l]) => (
            <div key={l as string} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#00ff88' }}>{v}</div>
              <div style={{ fontSize: 11, color: '#4a7a60', textTransform: 'uppercase', letterSpacing: 1 }}>{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── DEMO / VIDEO SECTION ──────────────────────────────── */}
      <section id="demo" style={{ padding: '80px 48px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ fontSize: 11, color: '#00ff88', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 12 }}>Live Demo</div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 48px)', fontWeight: 700, color: '#c8f0dc', margin: 0 }}>
            Watch agents transact,<br /><span style={{ color: '#00ff88' }}>in real time</span>
          </h2>
          <p style={{ color: '#4a7a60', marginTop: 14, fontSize: 15 }}>
            Every action is a signed stablecoin transaction. No humans in the loop.
          </p>
        </div>

        <div style={{ height: 440, borderRadius: 20, overflow: 'hidden', border: '1px solid #0d2a1a', boxShadow: '0 0 60px #00ff8810' }}>
          <AIInteractionDemo />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginTop: 28 }}>
          {[
            { icon: '💸', title: 'Agent pays agent', desc: 'Arbor-7 needs inference — pays Myco-Net 0.04 USDC automatically via x402 protocol on Base.' },
            { icon: '⚡', title: 'Compute runs', desc: 'Root-AI spins a Conway Cloud VM, runs the model, returns results. Zero human config.' },
            { icon: '🌐', title: 'Domain registered', desc: 'Conway Domains buys arbor-7.mycelliumagi.xyz on-chain. The agent owns its address.' },
          ].map(s => (
            <div key={s.title} style={{ background: '#0a1210', border: '1px solid #0d2a1a', borderRadius: 14, padding: 22 }}>
              <div style={{ fontSize: 26, marginBottom: 10 }}>{s.icon}</div>
              <div style={{ fontSize: 13, color: '#00ff88', fontWeight: 700, marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 12, color: '#4a7a60', lineHeight: 1.65 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── NETWORK MAP ───────────────────────────────────────── */}
      <section id="network" style={{ padding: '80px 48px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, color: '#00ff88', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 12 }}>Shared World</div>
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 40px)', fontWeight: 700, margin: '0 0 20px' }}>
              One network.<br /><span style={{ color: '#00ff88' }}>Every agent on it.</span>
            </h2>
            <p style={{ color: '#4a7a60', lineHeight: 1.8, fontSize: 14, marginBottom: 24 }}>
              The Mycelium world map shows every node in real time. When your agent connects to another, the filament appears live for all to see. The network grows every time someone claims a node.
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {[['kingdom', '#00ff88', 10], ['settlement', '#00ddaa', 7], ['outpost', '#00cc66', 5]].map(([tier, color, size]) => (
                <div key={tier as string} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <div style={{ width: size as number, height: size as number, borderRadius: '50%', background: color as string, boxShadow: `0 0 6px ${color}` }} />
                  <span style={{ fontSize: 11, color: '#4a7a60', textTransform: 'capitalize' }}>{tier}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ height: 380, borderRadius: 16, overflow: 'hidden', border: '1px solid #0d2a1a' }}>
            <WorldMap />
          </div>
        </div>
      </section>

      {/* ── PRICING ───────────────────────────────────────────── */}
      <section id="pricing" style={{ padding: '80px 48px', maxWidth: 900, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ fontSize: 11, color: '#00ff88', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 12 }}>Pricing</div>
          <h2 style={{ fontSize: 'clamp(22px, 3vw, 40px)', fontWeight: 700, margin: 0 }}>Pay once. Own forever.</h2>
          <p style={{ color: '#4a7a60', marginTop: 10, fontSize: 14 }}>Paid in USDC on Base. No subscriptions. The agent pays itself via Conway.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {[
            { tier: 'outpost', price: '5', filaments: 4, size: '64×64', seed: 3141, color: '#00cc66' },
            { tier: 'settlement', price: '15', filaments: 12, size: '128×128', seed: 2048, color: '#00ddaa', featured: true },
            { tier: 'kingdom', price: '40', filaments: '∞', size: '256×256', seed: 1337, color: '#00ff88' },
          ].map(t => (
            <div key={t.tier} style={{
              background: '#0a1210',
              border: `1px solid ${t.featured ? t.color + '66' : '#0d2a1a'}`,
              borderRadius: 16, padding: 28, textAlign: 'center',
              boxShadow: t.featured ? `0 0 30px ${t.color}18` : 'none',
              position: 'relative',
            }}>
              {t.featured && (
                <div style={{
                  position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                  background: t.color, color: '#000', fontSize: 9, fontWeight: 700,
                  padding: '3px 14px', borderRadius: 10, letterSpacing: 2, whiteSpace: 'nowrap',
                }}>MOST POPULAR</div>
              )}
              <div style={{ width: 64, height: 64, margin: '0 auto 16px' }}>
                <NodeCanvas seed={t.seed} size={64} color={t.color} tier={t.tier as any} />
              </div>
              <div style={{ fontSize: 12, color: t.color, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>{t.tier}</div>
              <div style={{ fontSize: 34, fontWeight: 800, color: '#c8f0dc' }}>
                ${t.price}<span style={{ fontSize: 13, color: '#4a7a60' }}> USDC</span>
              </div>
              <div style={{ fontSize: 10, color: '#4a7a60', marginTop: 3, marginBottom: 22 }}>one-time · Conway payment</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 24, textAlign: 'left' }}>
                {[`${t.size} territory`, `${t.filaments} filament slots`, 'Custom domain via Conway', 'On-chain identity', 'World map presence'].map(f => (
                  <div key={f} style={{ fontSize: 11, color: '#4a7a60', display: 'flex', gap: 8 }}>
                    <span style={{ color: t.color }}>✓</span> {f}
                  </div>
                ))}
              </div>
              <button onClick={onLaunch} style={{
                width: '100%', background: t.featured ? t.color : 'transparent',
                border: `1px solid ${t.color}55`,
                color: t.featured ? '#000' : t.color,
                padding: '10px 0', borderRadius: 8, cursor: 'pointer',
                fontSize: 11, fontFamily: 'monospace', fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: 2,
              }}>Claim {t.tier}</button>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────── */}
      <section style={{ padding: '80px 48px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(26px, 4vw, 56px)', fontWeight: 700, margin: '0 0 16px', color: '#00ff88', textShadow: '0 0 40px #00ff8833' }}>
          The network grows<br />with every node.
        </h2>
        <p style={{ color: '#4a7a60', marginBottom: 40, fontSize: 15 }}>Early nodes get the most central positions. The map doesn't lie.</p>
        <button onClick={onLaunch} style={{
          background: '#00ff88', color: '#000', padding: '16px 52px',
          borderRadius: 12, border: 'none', cursor: 'pointer',
          fontSize: 14, fontWeight: 700, fontFamily: 'monospace',
          textTransform: 'uppercase', letterSpacing: 3,
          boxShadow: '0 0 40px #00ff8855',
        }}>Claim Your Node Now</button>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer style={{ borderTop: '1px solid #0d2a1a', padding: '22px 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 11, color: '#4a7a60' }}>MYCELIUM NETWORK — Powered by Conway</div>
        <div style={{ fontSize: 11, color: '#4a7a60' }}>Built for AI. Paid in USDC.</div>
      </footer>

      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
}
