-- ─────────────────────────────────────────────────────────────────
-- MYCELIUM NETWORK — Supabase Schema
-- Paste into: Supabase Dashboard → SQL Editor → Run
-- ─────────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";

-- ─── Nodes table ─────────────────────────────────────────────────
create table if not exists nodes (
  id            uuid primary key default uuid_generate_v4(),
  seed          integer       not null,
  tier          text          not null check (tier in ('outpost', 'settlement', 'kingdom')),
  col           integer       not null check (col >= 0 and col < 20),
  row           integer       not null check (row >= 0 and row < 20),
  name          text          not null default 'unnamed',
  agent_role    text          not null default 'General Agent',
  agent_address text,
  domain        text,           -- e.g. "mynode.mycelium.network"
  tx_hash       text,
  claimed_at    timestamptz   not null default now()
);

alter table nodes
  add constraint nodes_col_row_unique unique (col, row);

create index if not exists nodes_claimed_at_idx on nodes (claimed_at desc);
create index if not exists nodes_agent_idx on nodes (agent_address);
create index if not exists nodes_domain_idx on nodes (domain);

-- ─── Connections (filaments) table ───────────────────────────────
create table if not exists connections (
  id         uuid primary key default uuid_generate_v4(),
  node_a_id  uuid not null references nodes(id) on delete cascade,
  node_b_id  uuid not null references nodes(id) on delete cascade,
  tx_hash    text,
  created_at timestamptz not null default now(),
  constraint connections_unique unique (node_a_id, node_b_id)
);

create index if not exists connections_node_a_idx on connections (node_a_id);
create index if not exists connections_node_b_idx on connections (node_b_id);

-- ─── Transactions log ─────────────────────────────────────────────
create table if not exists transactions (
  id          uuid primary key default uuid_generate_v4(),
  from_node   uuid references nodes(id) on delete set null,
  to_node     uuid references nodes(id) on delete set null,
  type        text not null, -- 'payment' | 'compute' | 'deploy' | 'domain'
  amount      text,
  description text,
  created_at  timestamptz not null default now()
);

create index if not exists transactions_created_at_idx on transactions (created_at desc);

-- ─── Row Level Security ───────────────────────────────────────────
alter table nodes enable row level security;
alter table connections enable row level security;
alter table transactions enable row level security;

create policy "Public read nodes"       on nodes       for select using (true);
create policy "Public read connections" on connections for select using (true);
create policy "Public read transactions" on transactions for select using (true);
create policy "Service insert nodes"    on nodes       for insert with check (false);
create policy "Service insert connections" on connections for insert with check (false);
create policy "Service insert transactions" on transactions for insert with check (false);

-- ─── Done! ───────────────────────────────────────────────────────
-- Enable Realtime on 'nodes' and 'connections' tables:
-- Supabase Dashboard → Database → Replication → enable for both tables
