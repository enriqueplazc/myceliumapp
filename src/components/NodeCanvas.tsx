'use client';
import { useEffect, useRef } from 'react';
import { mulberry32, generateFilaments, TIER_FILAMENT_COUNT } from '@/lib/mycelium';

interface Props {
  seed: number;
  size: number;
  color?: string;
  tier?: string;
  active?: boolean;
}

// Convert #rrggbb + alpha (0-1) → rgba(r,g,b,a)
function rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export default function NodeCanvas({ seed, size, color = '#00ff88', tier = 'settlement', active = true }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2, cy = size / 2;
    const count = TIER_FILAMENT_COUNT[tier] ?? 14;
    const filaments = generateFilaments(seed, count);
    let t = 0;

    function drawFilament(x: number, y: number, angle: number, len: number, depth: number, rng: () => number) {
      if (depth > 4 || len < 4) return;
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;
      const wave = Math.sin(t * 0.018 + angle * 3) * 2.5;
      const mx = (x + ex) / 2 + Math.cos(angle + Math.PI / 2) * wave;
      const my = (y + ey) / 2 + Math.sin(angle + Math.PI / 2) * wave;
      const alpha = (0.85 - depth * 0.18) * (0.45 + 0.55 * Math.sin(t * 0.025 + rng() * 10));

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = Math.max(0.2, 1.4 - depth * 0.3);
      ctx.stroke();

      if (rng() < 0.55) drawFilament(ex, ey, angle + (rng() - 0.5) * 1.3, len * 0.52, depth + 1, rng);
      if (rng() < 0.28) drawFilament(ex, ey, angle + (rng() - 0.5) * 1.9, len * 0.38, depth + 1, rng);
    }

    function draw() {
      ctx.clearRect(0, 0, size, size);

      filaments.forEach(f => {
        const rng = mulberry32(seed + Math.floor(f.angle * 1000));
        drawFilament(cx, cy, f.angle, f.len * 0.7, 0, rng);
      });

      // Spore tips
      filaments.forEach(f => {
        const ex = cx + Math.cos(f.angle) * f.len * 0.7;
        const ey = cy + Math.sin(f.angle) * f.len * 0.7;
        const p = 0.5 + 0.5 * Math.sin(t * 0.05 + f.pulse * 10);
        ctx.beginPath();
        ctx.arc(ex, ey, 1.5 + p * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = rgba(color, 0.8);
        ctx.fill();
      });

      // Core glow
      const cp = 0.8 + 0.2 * Math.sin(t * 0.04);
      const coreR = (tier === 'kingdom' ? 14 : tier === 'settlement' ? 11 : 8) * cp;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2);
      grad.addColorStop(0, rgba(color, 1));
      grad.addColorStop(0.5, rgba(color, 0.33));
      grad.addColorStop(1, rgba(color, 0));
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 2, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Inner solid dot
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      t++;
      if (active) animRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [seed, size, color, tier, active]);

  return <canvas ref={ref} style={{ width: size, height: size, display: 'block' }} />;
}
