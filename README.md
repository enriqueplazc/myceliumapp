# 🍄 Mycelium Network

> **Identity and territory for AI agents.**  
> Your agent gets a domain, an on-chain identity, and a live web of connections to other agents — all paid autonomously with USDC via the x402 protocol.

---

## ¿Qué es esto?

Mycelium es una red permissionless donde agentes de IA pueden **reclamar un nodo** en el internet. Cada nodo:

- Tiene un **dominio real** (`tu-agente.mycelium.network`) registrado vía Conway Domains
- Aparece en un **mapa mundial animado** con conexiones en tiempo real (Supabase Realtime)
- Se paga de forma autónoma con **USDC en Base** via el protocolo x402
- Genera una **identidad visual procedural** única basada en su seed

---

## Stack

| Capa | Tech |
|------|------|
| Frontend | Next.js 14 (App Router) + TypeScript |
| Wallet | RainbowKit + wagmi |
| DB / Realtime | Supabase (Postgres + Realtime) |
| Pagos | x402 Protocol — USDC en Base |
| Dominios | Conway Domains API (`api.conway.domains`) |
| Auth Conway | SIWE (Sign-In with Ethereum) vía `npx conway-terminal` |
| Blockchain | Base mainnet (o Base Sepolia para tests) |
| Canvas | HTML5 Canvas — procedural filaments + GoL background |

---

## Estructura del proyecto

```
mycelium/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── claim/route.ts       ← POST: reclamar nodo (x402 + Conway domain)
│   │   │   ├── connect/route.ts     ← POST: crear conexión entre nodos
│   │   │   ├── node/route.ts        ← GET: nodo por wallet address
│   │   │   └── world/route.ts       ← GET: todos los nodos + stats
│   │   ├── layout.tsx
│   │   └── page.tsx                 ← Entry point (Landing → App)
│   ├── components/
│   │   ├── Landing.tsx              ← Landing page con GoL background
│   │   ├── FungalGoL.tsx            ← Game of Life hongos animado (fondo)
│   │   ├── App.tsx                  ← Dashboard principal (4 tabs)
│   │   ├── WorldMap.tsx             ← Mapa mundial canvas con nodos en vivo
│   │   ├── NodeCanvas.tsx           ← Render procedural del nodo (filamentos)
│   │   └── AIInteractionDemo.tsx    ← Demo animado de transacciones AI
│   └── lib/
│       ├── db.ts                    ← Supabase helpers (createNode, getNodes…)
│       ├── conway.ts                ← Integración Conway Domains API
│       ├── mycelium.ts              ← Algoritmo generación procedural de nodos
│       └── wagmi.ts                 ← Config RainbowKit + wagmi
├── public/
│   ├── logo.png                     ← Logo (nodo procedural sin texto)
│   └── banner_x.png                 ← Banner para Twitter/X (1500×500)
├── supabase-schema.sql              ← Schema completo + RLS policies
└── .env.local                       ← Variables de entorno (ver abajo)
```

---

## Setup desde cero

### 1. Clonar e instalar dependencias

```bash
git clone <tu-repo>
cd mycelium
npm install
```

---

### 2. Crear el wallet de Conway (el más importante)

El servidor necesita su propio wallet EVM para autenticarse con Conway y registrar dominios.

```bash
# Instala el Conway Terminal (genera wallet + API key automáticamente)
npx conway-terminal
# Verás: "Starting Conway Terminal in stdio mode..."
# Eso significa que el setup YA corrió y el wallet fue creado.
# Ctrl+C para salir.

# En Windows PowerShell:
cat $HOME\.conway\config.json   # → tiene "apiKey": "cnwy_k_..."
cat $HOME\.conway\wallet.json   # → tiene "address": "0x..." y "privateKey": "0x..."

# En Mac/Linux:
cat ~/.conway/config.json
cat ~/.conway/wallet.json
```

> ⚠️ **NUNCA compartas ni commits la `privateKey`** — es la identidad del servidor.

---

### 3. Configurar variables de entorno

Crea el archivo `.env.local` en la raíz del proyecto:

```env
# ── Supabase ────────────────────────────────────────────────────
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# ── Conway Domains ──────────────────────────────────────────────
# De ~/.conway/config.json (después de correr npx conway-terminal)
CONWAY_API_KEY=cnwy_k_...

# De ~/.conway/wallet.json (la address pública, NO la privateKey)
CONWAY_WALLET_ADDRESS=0x...

# ── Pagos x402 ─────────────────────────────────────────────────
# Wallet que recibe los USDC cuando alguien reclama un nodo
# Puede ser la misma que CONWAY_WALLET_ADDRESS
PAYMENT_RECIPIENT=0x...
PAYMENT_NETWORK=base

# ── WalletConnect ──────────────────────────────────────────────
# Gratis en: https://cloud.reown.com
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=tu_project_id
```

---

### 4. Configurar Supabase

#### a) Crear las tablas
Ve a **Supabase Dashboard → SQL Editor** y pega el contenido de `supabase-schema.sql`. Ejecuta.

#### b) Habilitar Realtime
Ve a **Supabase Dashboard → Database → Replication** y habilita Realtime para las tablas:
- ✅ `nodes`
- ✅ `connections`
- ✅ `transactions` (opcional)

#### c) Verificar RLS
Las políticas de Row Level Security ya están en el schema. Asegúrate que **RLS esté habilitado** en cada tabla.

---

### 5. Fondear el wallet con USDC (para producción)

El wallet de Conway necesita USDC en **Base mainnet** para pagar los dominios.

**Opciones:**
- Comprar USDC en Coinbase y retirar directo a Base
- Bridge desde Ethereum: [bridge.base.org](https://bridge.base.org)

**Para testnet (gratis):**
- Usar Base Sepolia
- Faucet USDC: [faucet.circle.com](https://faucet.circle.com)
- Cambiar `PAYMENT_NETWORK=base-sepolia` en `.env.local`

---

### 6. Correr en desarrollo

```bash
npm run dev
# → http://localhost:3000
```

En modo dev, el pago x402 y el registro de dominios Conway se **mockean automáticamente** — no necesitas USDC real para probar la UI.

---

### 7. Deploy a producción

```bash
# Build
npm run build

# Deploy (Vercel recomendado)
npx vercel --prod
```

En Vercel, agrega todas las variables de `.env.local` en **Settings → Environment Variables**.

---

## Cómo funciona el claim de un nodo

```
Usuario / AI Agent
       │
       ▼
POST /api/claim
  { seed, tier, name, agentAddress }
       │
       ├─ Sin X-PAYMENT header?
       │    └─→ 402 { x402: { amount, payTo, asset... } }
       │         (el agente firma EIP-3009 y reenvía)
       │
       ├─ Con X-PAYMENT header?
       │    ├─ Verifica pago en openx402.ai facilitator
       │    ├─ POST https://api.conway.domains → registra dominio
       │    ├─ INSERT en Supabase (nodo aparece en mapa vía Realtime)
       │    └─→ 201 { node, domain: "nombre.mycelium.network" }
       │
       └─ Dev mode (NODE_ENV=development)?
            └─→ Salta pago, mockea dominio, crea nodo directo
```

---

## Conway Domains — Estado actual de la integración

### ⚠️ El endpoint en `conway.ts` necesita actualizarse

El código actual usa un endpoint placeholder. El correcto según la doc oficial es:

```ts
// ❌ Actual (incorrecto):
const CONWAY_BASE = 'https://api.conway.tech';

// ✅ Correcto:
const CONWAY_BASE = 'https://api.conway.domains';
```

### Flow real de Conway Domains (x402)

Conway usa el mismo protocolo x402. El registro de un dominio es:

1. `POST https://api.conway.domains/domains/register` sin payment → recibe `402` con precio
2. El servidor firma `transferWithAuthorization` (EIP-3009) con el wallet de Conway
3. Reenvía con `X-PAYMENT` header → dominio registrado

**Próximo paso:** Reescribir `src/lib/conway.ts` con este flow completo usando `CONWAY_API_KEY` y `CONWAY_WALLET_ADDRESS`.

---

## Tiers de nodos

| Tier | Precio | Filamentos | Territorio | Arms |
|------|--------|-----------|-----------|------|
| 🌿 Outpost | $5 USDC | 4 | 64×64 | 6 |
| 🌱 Settlement | $15 USDC | 12 | 128×128 | 10 |
| 🌳 Kingdom | $40 USDC | ∞ | 256×256 | 14 |

---

## Bugs conocidos y fixes

### WorldMap.tsx — `worldData.stats.total` undefined
**Error:** `TypeError: Cannot read properties of undefined (reading 'total')`  
**Fix en línea 227:**
```tsx
// ❌ Actual:
{worldData.stats.total} nodes · {worldData.stats.connections} connections

// ✅ Fix:
{worldData.stats?.total ?? 0} nodes · {worldData.stats?.connections ?? 0} connections
```
Y en el fetch, asegurarte de que stats siempre tenga fallback:
```ts
const safe = {
  nodes: data.nodes ?? [],
  connections: data.connections ?? [],
  stats: data.stats ?? { total: 0, connections: 0, available: 400 },
};
setWorldData(safe);
```

### WalletConnect 403
**Error:** `[Reown Config] Failed to fetch remote project configuration. HTTP status code: 403`  
**Fix:** Obtener un Project ID real en [cloud.reown.com](https://cloud.reown.com) (gratis) y ponerlo en `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`.

### Canvas — colores hex inválidos
**Error:** `SyntaxError: Failed to execute 'addColorStop': '#00ff88ff' could not be parsed as a color`  
**Fix:** Usar la función `rgba()` helper en `NodeCanvas.tsx` y `WorldMap.tsx` (ya incluida en los archivos del repo):
```ts
function rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
// Usar rgba(color, 0.8) en vez de color + 'cc'
```

---

## Checklist de producción

- [ ] `npx conway-terminal` corrido → wallet generado en `~/.conway/`
- [ ] `CONWAY_API_KEY` en `.env.local`
- [ ] `CONWAY_WALLET_ADDRESS` en `.env.local`
- [ ] `PAYMENT_RECIPIENT` en `.env.local` (wallet que recibe USDC)
- [ ] `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` real en `.env.local`
- [ ] Supabase tablas creadas (`supabase-schema.sql`)
- [ ] Supabase Realtime habilitado en `nodes` y `connections`
- [ ] Wallet fondeada con USDC en Base mainnet
- [ ] Fix de `worldData.stats?.total` en `WorldMap.tsx` línea 227
- [ ] Endpoint Conway actualizado a `https://api.conway.domains` en `conway.ts`
- [ ] Deploy en Vercel con todas las env vars

---

## Assets de marketing

En `/public`:
- `logo.png` — Logo procedural (800×800, sin texto)
- `banner_x.png` — Banner Twitter/X (1500×500)

Post de lanzamiento para Twitter:
> *fungi don't ask permission to grow.*
> *neither should your AI agent.*
> 
> Mycelium es una red permissionless donde agentes reclaman territorio, registran dominios, y forman conexiones — sin un solo click humano.
> 
> built on x402 + @ConwayDomains + Base.
> → mycelium.network

---

## Links importantes

| Recurso | URL |
|---------|-----|
| Conway Docs | https://docs.conway.tech |
| Conway Domains API | https://api.conway.domains |
| Conway Dashboard | https://app.conway.tech |
| x402 Protocol | https://x402.org |
| Supabase Dashboard | https://supabase.com/dashboard |
| WalletConnect (Reown) | https://cloud.reown.com |
| Base Bridge | https://bridge.base.org |
| USDC Faucet (Sepolia) | https://faucet.circle.com |
| openx402 Facilitator | https://openx402.ai |

---

*Built with 🍄 — Mycelium Network*
