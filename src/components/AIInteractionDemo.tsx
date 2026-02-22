'use client';
import { useState, useEffect } from 'react';
import NodeCanvas from './NodeCanvas';

const AGENTS = [
  { id: 'arbor', name: 'Arbor-7', role: 'Data Agent', x: 14, y: 50, color: '#00ff88', seed: 1337, tier: 'kingdom' as const },
  { id: 'myco', name: 'Myco-Net', role: 'Payment Agent', x: 50, y: 18, color: '#00ddaa', seed: 4201, tier: 'settlement' as const },
  { id: 'hypha', name: 'Hypha-X', role: 'Deploy Agent', x: 86, y: 50, color: '#ffaa00', seed: 8888, tier: 'settlement' as const },
  { id: 'root', name: 'Root-AI', role: 'Compute Agent', x: 50, y: 82, color: '#00cc66', seed: 2048, tier: 'outpost' as const },
];

const STEPS = [
  { from: 'arbor', to: 'myco', msg: 'Requesting 0.04 USDC for inference job #4821', type: 'payment' },
  { from: 'myco', to: 'arbor', msg: 'Payment authorized ✓ — tx 0x4f3a...c821', type: 'confirm' },
  { from: 'arbor', to: 'root', msg: 'Run model: claude-opus-4-6, 1024 tokens', type: 'compute' },
  { from: 'root', to: 'hypha', msg: 'Inference complete → deploy to mycelliumagi.xyz', type: 'deploy' },
  { from: 'hypha', to: 'arbor', msg: 'Deployed ✓ at arbor-7.mycelliumagi.xyz', type: 'success' },
  { from: 'arbor', to: 'myco', msg: 'Register domain: arbor-7.mycelliumagi.xyz via Conway', type: 'domain' },
  { from: 'myco', to: 'arbor', msg: 'Domain registered ✓ — Conway Domains on-chain tx confirmed', type: 'confirm' },
];

const TYPE_COLOR: Record<string, string> = {
  payment: '#ffaa00', confirm: '#00ff88', compute: '#aa88ff',
  deploy: '#00ddaa', success: '#00ff88', domain: '#ffaa00',
};
const TYPE_ICON: Record<string, string> = {
  payment: '💸', confirm: '✓', compute: '⚡', deploy: '🚀', success: '🌿', domain: '🌐',
};
const STEP_DELAYS = [0, 1800, 3400, 5100, 6700, 8200, 9900];

export default function AIInteractionDemo() {
  const [step, setStep] = useState(-1);
  const [messages, setMessages] = useState<typeof STEPS[0][]>([]);

  useEffect(() => {
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      setStep(-1); setMessages([]);
      STEP_DELAYS.forEach((delay, i) => {
        const t = setTimeout(() => {
          setStep(i);
          setMessages(prev => [...prev.slice(-4), STEPS[i]]);
        }, delay + 600);
        timeouts.push(t);
      });
      const reset = setTimeout(() => run(), 13000);
      timeouts.push(reset);
    };
    run();
    return () => timeouts.forEach(clearTimeout);
  }, []);

  const getAgent = (id: string) => AGENTS.find(a => a.id === id);
  const activeStep = step >= 0 ? STEPS[step] : null;

  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: '#050a06', overflow: 'hidden',
    }}>
      {/* Grid background */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.07 }}>
        <defs>
          <pattern id="demo-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#00ff88" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#demo-grid)" />
      </svg>

      {/* Connection lines SVG */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {/* Static dim connections */}
        {[[0,1],[0,3],[1,2],[2,3],[0,2],[1,3]].map(([ai, bi], i) => {
          const a = AGENTS[ai], b = AGENTS[bi];
          return (
            <line key={i}
              x1={`${a.x}%`} y1={`${a.y}%`} x2={`${b.x}%`} y2={`${b.y}%`}
              stroke="#00ff8812" strokeWidth="1" strokeDasharray="5 10"
            />
          );
        })}
        {/* Active connection */}
        {activeStep && (() => {
          const a = getAgent(activeStep.from), b = getAgent(activeStep.to);
          if (!a || !b) return null;
          const col = TYPE_COLOR[activeStep.type] ?? '#00ff88';
          return (
            <>
              <line
                x1={`${a.x}%`} y1={`${a.y}%`} x2={`${b.x}%`} y2={`${b.y}%`}
                stroke={col} strokeWidth="1.5" opacity="0.5"
                style={{ filter: `drop-shadow(0 0 4px ${col})` }}
              />
              {/* Animated dot along line */}
              <circle r="3" fill={col} opacity="0.9">
                <animateMotion
                  dur="1.2s"
                  repeatCount="indefinite"
                  path={`M ${a.x * 4} ${a.y * 3.5} L ${b.x * 4} ${b.y * 3.5}`}
                />
              </circle>
            </>
          );
        })()}
      </svg>

      {/* Agent nodes */}
      {AGENTS.map(agent => {
        const isActive = activeStep?.from === agent.id || activeStep?.to === agent.id;
        return (
          <div key={agent.id} style={{
            position: 'absolute',
            left: `${agent.x}%`, top: `${agent.y}%`,
            transform: 'translate(-50%, -50%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            zIndex: 2,
          }}>
            <div style={{
              width: 76, height: 76, borderRadius: '50%',
              border: `2px solid ${isActive ? agent.color + '88' : agent.color + '22'}`,
              background: '#050a06',
              boxShadow: isActive ? `0 0 24px ${agent.color}44` : `0 0 10px ${agent.color}11`,
              overflow: 'hidden',
              transition: 'all 0.4s ease',
            }}>
              <NodeCanvas seed={agent.seed} size={76} color={agent.color} tier={agent.tier} />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontFamily: 'monospace', fontSize: 11,
                color: isActive ? agent.color : agent.color + 'aa',
                fontWeight: 700, letterSpacing: 1, whiteSpace: 'nowrap',
                transition: 'color 0.3s',
              }}>{agent.name}</div>
              <div style={{ fontFamily: 'monospace', fontSize: 9, color: '#4a7a60', whiteSpace: 'nowrap' }}>{agent.role}</div>
            </div>
          </div>
        );
      })}

      {/* Message log */}
      <div style={{
        position: 'absolute', bottom: 16, left: 16, right: 16,
        display: 'flex', flexDirection: 'column', gap: 6, zIndex: 5,
      }}>
        {messages.slice(-3).map((msg, i) => {
          const from = getAgent(msg.from), to = getAgent(msg.to);
          const isLatest = i === Math.min(messages.length - 1, 2);
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: '#0a1a10cc',
              backdropFilter: 'blur(10px)',
              border: `1px solid ${TYPE_COLOR[msg.type]}22`,
              borderLeft: `2px solid ${TYPE_COLOR[msg.type]}`,
              borderRadius: 8, padding: '7px 12px',
              opacity: isLatest ? 1 : 0.45,
              animation: isLatest ? 'fadeUp 0.35s ease' : 'none',
            }}>
              <span style={{ fontSize: 13, flexShrink: 0 }}>{TYPE_ICON[msg.type]}</span>
              <div style={{ fontFamily: 'monospace', fontSize: 10.5, color: '#c8f0dc', flex: 1, lineHeight: 1.4 }}>
                <span style={{ color: from?.color ?? '#00ff88' }}>{from?.name}</span>
                <span style={{ color: '#4a7a60' }}> → </span>
                <span style={{ color: to?.color ?? '#00ddaa' }}>{to?.name}</span>
                <span style={{ color: '#4a7a60' }}>: </span>
                <span>{msg.msg}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress */}
      <div style={{
        position: 'absolute', top: 12, right: 12,
        fontFamily: 'monospace', fontSize: 10, color: '#4a7a60',
        background: '#0a1a1088', borderRadius: 6, padding: '4px 10px',
        border: '1px solid #0d2a1a',
      }}>
        step {Math.max(0, step + 1)}/{STEPS.length}
      </div>
    </div>
  );
}
