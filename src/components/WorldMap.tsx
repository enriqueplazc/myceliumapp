'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { mulberry32, generateFilaments, TIER_RADIUS } from '@/lib/mycelium';
import { MyceliumNode, Connection } from '@/lib/db';

const COLS = 20, ROWS = 20;
const COLORS: Record<string, string> = {
  kingdom: '#00ff88',
  settlement: '#00ddaa',
  outpost: '#00cc66',
};

// Convert #rrggbb + alpha (0-1) → rgba(r,g,b,a)
function rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

interface WorldData {
  nodes: MyceliumNode[];
  connections: Connection[];
  stats: { total: number; connections: number; available: number };
}

interface Props {
  newNode?: MyceliumNode | null;
  highlightAddress?: string;
  onNodeClick?: (node: MyceliumNode) => void;
}

export default function WorldMap({ newNode, highlightAddress, onNodeClick }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [worldData, setWorldData] = useState<WorldData>({ nodes: [], connections: [], stats: { total: 0, connections: 0, available: 400 } });
  const [tooltip, setTooltip] = useState<{ x: number; y: number; node: MyceliumNode } | null>(null);
  const dataRef = useRef<WorldData>(worldData);

  useEffect(() => {
    fetch('/api/world').then(r => r.json()).then((data) => {
      setWorldData(data);
      dataRef.current = data;
    }).catch(console.error);

    import('@supabase/supabase-js').then(({ createClient }) => {
      const sb = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      sb.channel('nodes-realtime')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'nodes' }, (payload: any) => {
          setWorldData(prev => {
            const next = { ...prev, nodes: [...prev.nodes, payload.new as MyceliumNode] };
            dataRef.current = next;
            return next;
          });
        })
        .subscribe();
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!newNode) return;
    setWorldData(prev => {
      const already = prev.nodes.find(n => n.id === newNode.id);
      if (already) return prev;
      const next = { ...prev, nodes: [...prev.nodes, newNode] };
      dataRef.current = next;
      return next;
    });
  }, [newNode]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const el: HTMLCanvasElement = canvas;
    const ctx = el.getContext('2d')!;
    let t = 0;

    function resize() {
      el.width = el.offsetWidth * window.devicePixelRatio;
      el.height = el.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    resize();
    window.addEventListener('resize', resize);

    function nodePos(node: MyceliumNode) {
      const W = el.offsetWidth, H = el.offsetHeight;
      const padX = W * 0.06, padY = H * 0.06;
      return {
        x: padX + (node.col / (COLS - 1)) * (W - padX * 2),
        y: padY + (node.row / (ROWS - 1)) * (H - padY * 2),
      };
    }

    function drawFilamentGrow(x: number, y: number, angle: number, len: number, depth: number, rng: () => number, color: string, alpha: number) {
      if (depth > 3 || len < 3) return;
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;
      const wave = Math.sin(t * 0.015 + angle * 2) * 2;
      const mx = (x + ex) / 2 + Math.cos(angle + Math.PI / 2) * wave;
      const my = (y + ey) / 2 + Math.sin(angle + Math.PI / 2) * wave;
      const a = alpha * (0.9 - depth * 0.2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.strokeStyle = rgba(color, a);
      ctx.lineWidth = Math.max(0.15, 0.8 - depth * 0.2);
      ctx.stroke();
      if (rng() < 0.4) drawFilamentGrow(ex, ey, angle + (rng() - 0.5) * 1.4, len * 0.5, depth + 1, rng, color, a);
    }

    function draw() {
      const { nodes, connections } = dataRef.current;
      const W = el.offsetWidth, H = el.offsetHeight;
      ctx.clearRect(0, 0, W, H);

      // Grid dots
      ctx.fillStyle = rgba('#00ff11', 0.025);
      for (let gx = 0; gx < W; gx += 28) for (let gy = 0; gy < H; gy += 28) {
        ctx.beginPath(); ctx.arc(gx, gy, 0.8, 0, Math.PI * 2); ctx.fill();
      }

      // Connections
      connections.forEach(conn => {
        const a = nodes.find(n => n.id === conn.node_a_id);
        const b = nodes.find(n => n.id === conn.node_b_id);
        if (!a || !b) return;
        const pa = nodePos(a), pb = nodePos(b);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = rgba('#00ff88', 0.12); ctx.lineWidth = 0.8; ctx.stroke();
        const prog = (Math.sin(t * 0.018 + a.col * 0.7 + b.row * 0.5) + 1) / 2;
        const px = pa.x + (pb.x - pa.x) * prog;
        const py = pa.y + (pb.y - pa.y) * prog;
        ctx.beginPath(); ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = rgba('#00ff88', 0.67); ctx.fill();
      });

      // Nodes
      nodes.forEach(node => {
        const pos = nodePos(node);
        const color = COLORS[node.tier] ?? '#00ff88';
        const isHighlight = node.agent_address === highlightAddress;
        const filaments = generateFilaments(node.seed, node.tier === 'kingdom' ? 10 : node.tier === 'settlement' ? 7 : 5);
        const maxLen = node.tier === 'kingdom' ? 26 : node.tier === 'settlement' ? 18 : 12;

        filaments.forEach(f => {
          const rng2 = mulberry32(node.seed + Math.floor(f.angle * 100));
          drawFilamentGrow(pos.x, pos.y, f.angle, f.len * maxLen / 80, 0, rng2, color, 0.5);
        });

        const r = TIER_RADIUS[node.tier] ?? 7;
        const pulse = (isHighlight ? 1.1 : 0.85) + 0.15 * Math.sin(t * 0.03 + node.col + node.row);
        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r * 3 * pulse);
        grad.addColorStop(0, rgba(color, 1));
        grad.addColorStop(0.4, rgba(color, 0.27));
        grad.addColorStop(1, rgba(color, 0));
        ctx.beginPath(); ctx.arc(pos.x, pos.y, r * 3 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = grad; ctx.fill();

        ctx.beginPath(); ctx.arc(pos.x, pos.y, r * pulse, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();

        ctx.beginPath(); ctx.arc(pos.x, pos.y, r * 0.35 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = '#000'; ctx.fill();

        if (isHighlight) {
          ctx.beginPath(); ctx.arc(pos.x, pos.y, r * 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(color, 0.53); ctx.lineWidth = 1.5; ctx.stroke();
        }
      });

      t++;
      animRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener('resize', resize); };
  }, [highlightAddress]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = ref.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const W = rect.width, H = rect.height;
    const padX = W * 0.06, padY = H * 0.06;
    const hit = worldData.nodes.find(node => {
      const nx = padX + (node.col / (COLS - 1)) * (W - padX * 2);
      const ny = padY + (node.row / (ROWS - 1)) * (H - padY * 2);
      return Math.hypot(mx - nx, my - ny) < 18;
    });
    setTooltip(hit ? { x: mx, y: my, node: hit } : null);
  }, [worldData.nodes]);

  const handleClick = useCallback((_e: React.MouseEvent<HTMLCanvasElement>) => {
    if (tooltip?.node && onNodeClick) onNodeClick(tooltip.node);
  }, [tooltip, onNodeClick]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas
        ref={ref}
        style={{ width: '100%', height: '100%', cursor: tooltip ? 'pointer' : 'default' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTooltip(null)}
        onClick={handleClick}
      />
      {tooltip && (
        <div style={{
          position: 'absolute',
          left: tooltip.x + 14, top: tooltip.y - 10,
          background: 'rgba(10,26,16,0.93)',
          border: '1px solid #0d2a1a',
          borderRadius: 8, padding: '8px 12px',
          pointerEvents: 'none', zIndex: 10,
          backdropFilter: 'blur(8px)',
        }}>
          <div style={{ fontSize: 12, color: COLORS[tooltip.node.tier], fontWeight: 700 }}>{tooltip.node.name}</div>
          <div style={{ fontSize: 10, color: '#4a7a60', marginTop: 2 }}>{tooltip.node.tier} · {tooltip.node.agent_role}</div>
          {tooltip.node.domain && <div style={{ fontSize: 10, color: '#00ddaa', marginTop: 2 }}>{tooltip.node.domain}</div>}
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 10, right: 10, fontFamily: 'monospace', fontSize: 10, color: '#4a7a60' }}>
        {worldData.stats.total} nodes · {worldData.stats.connections} connections
      </div>
    </div>
  );
}
