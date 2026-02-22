'use client';
import { useEffect, useRef } from 'react';

// Each cell belongs to a "species" (0=dead, 1-4=alive species)
// Species compete: majority of neighbors determines offspring species
const SPECIES_COLORS = [
  null,                    // 0 = dead
  [0, 255, 136],          // 1 = green (dominant)
  [0, 221, 170],          // 2 = teal
  [255, 170, 0],          // 3 = amber
  [170, 100, 255],        // 4 = purple
];

const CELL = 12;

export default function FungalGoL() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let cols: number, rows: number;
    let grid: Uint8Array, next: Uint8Array, age: Uint8Array;
    let animId: number;

    const el = canvas; // capture non-null reference for closures

    function resize() {
      const parent = el.parentElement!;
      el.width  = parent.clientWidth;
      el.height = parent.clientHeight;
      cols = Math.ceil(el.width  / CELL) + 1;
      rows = Math.ceil(el.height / CELL) + 1;
      init();
    }

    function init() {
      grid = new Uint8Array(cols * rows);
      next = new Uint8Array(cols * rows);
      age  = new Uint8Array(cols * rows);
      for (let i = 0; i < grid.length; i++) {
        grid[i] = Math.random() < 0.28 ? (Math.floor(Math.random() * 4) + 1) : 0;
        age[i]  = grid[i] ? Math.floor(Math.random() * 30) : 0;
      }
    }

    function step() {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const counts = [0, 0, 0, 0, 0]; // per species neighbor count
          let total = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue;
              const s = grid[((y+dy+rows)%rows)*cols+((x+dx+cols)%cols)];
              if (s) { counts[s]++; total++; }
            }
          }
          const cur = grid[y*cols+x];
          let nxt = 0;
          if (cur) {
            // Survival: 2 or 3 neighbors
            if (total === 2 || total === 3) nxt = cur;
          } else {
            // Birth: exactly 3 neighbors → majority species wins
            if (total === 3) {
              let maxC = 0, winner = 1;
              for (let s = 1; s <= 4; s++) { if (counts[s] > maxC) { maxC = counts[s]; winner = s; } }
              nxt = winner;
            }
          }
          next[y*cols+x] = nxt;
        }
      }
      for (let i = 0; i < grid.length; i++) {
        age[i] = next[i] ? Math.min(age[i]+1, 80) : 0;
      }
      const tmp = grid; grid = next; next = tmp;
    }

    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, el.width, el.height);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const s = grid[y*cols+x];
          if (!s) continue;
          const col = SPECIES_COLORS[s]!;
          const a = age[y*cols+x];
          // Young cells bright, old cells dim — like spores vs mycelium
          let opacity: number;
          if (a < 4)       opacity = 0.9;
          else if (a < 15) opacity = 0.55;
          else if (a < 40) opacity = 0.22;
          else             opacity = 0.09;
          ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${opacity})`;
          // Older cells get slightly larger (hyphal growth)
          const sz = a < 8 ? CELL - 3 : CELL - 2;
          const off = a < 8 ? 1.5 : 1;
          ctx.fillRect(x*CELL+off, y*CELL+off, sz, sz);
        }
      }
      frame++;
      if (frame % 3 === 0) {
        step();
        // Occasionally seed new spores to keep it alive
        if (frame % 180 === 0) {
          let alive = 0;
          for (let i = 0; i < grid.length; i++) alive += grid[i] ? 1 : 0;
          if (alive < cols * rows * 0.04) init();
        }
      }
      animId = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize);
    draw();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.35 }}
    />
  );
}
