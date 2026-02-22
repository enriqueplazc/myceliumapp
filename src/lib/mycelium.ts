// ─────────────────────────────────────────────────────────────────
// MYCELIUM — Procedural node generation
// Each seed produces a unique, deterministic filament pattern
// ─────────────────────────────────────────────────────────────────

export function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Filament {
  angle: number;
  len: number;
  branches: number;
  thickness: number;
  pulse: number;
}

export function generateFilaments(seed: number, count = 14): Filament[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + rng() * 0.5;
    const len = 55 + rng() * 85;
    return {
      angle,
      len,
      branches: Math.floor(rng() * 3) + 1,
      thickness: rng() * 1.5 + 0.4,
      pulse: rng(),
    };
  });
}

// Derive a color from a wallet address (for consistent agent identity)
export function addressToColor(address: string): string {
  const colors = ['#00ff88', '#00ddaa', '#00cc66', '#44ffaa', '#88ffcc'];
  let hash = 0;
  for (let i = 0; i < address.length; i++) hash = address.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export const TIER_FILAMENT_COUNT: Record<string, number> = {
  outpost: 8,
  settlement: 14,
  kingdom: 22,
};

export const TIER_RADIUS: Record<string, number> = {
  outpost: 5,
  settlement: 7,
  kingdom: 10,
};

export const TIER_PRICES: Record<string, string> = {
  outpost: '5',
  settlement: '15',
  kingdom: '40',
};
