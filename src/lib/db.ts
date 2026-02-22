import { createClient } from '@supabase/supabase-js';

function getServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export function getBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export interface MyceliumNode {
  id: string;
  seed: number;
  tier: 'outpost' | 'settlement' | 'kingdom';
  col: number;
  row: number;
  name: string;
  agent_role: string;
  agent_address: string | null;
  domain: string | null;
  tx_hash: string | null;
  claimed_at: string;
}

export interface Connection {
  id: string;
  node_a_id: string;
  node_b_id: string;
  tx_hash: string | null;
  created_at: string;
}

export interface Transaction {
  id: string;
  from_node: string | null;
  to_node: string | null;
  type: 'payment' | 'compute' | 'deploy' | 'domain';
  amount: string | null;
  description: string | null;
  created_at: string;
}

export const db = {
  async createNode(data: {
    seed: number;
    tier: string;
    name: string;
    agentRole: string;
    agentAddress?: string;
    domain?: string;
    txHash?: string;
  }): Promise<MyceliumNode> {
    const client = getServerClient();
    const occupied = await this.getOccupiedCoords();
    let col = 0, row = 0, found = false;
    outer: for (let r = 0; r < 20; r++) {
      for (let c = 0; c < 20; c++) {
        if (!occupied.has(`${c},${r}`)) { col = c; row = r; found = true; break outer; }
      }
    }
    if (!found) throw new Error('World is full — no available coordinates');

    const { data: node, error } = await client.from('nodes').insert({
      seed: data.seed % 2147483647, // clamp to PostgreSQL int4 max
      tier: data.tier,
      col, row,
      name: data.name,
      agent_role: data.agentRole,
      agent_address: data.agentAddress ?? null,
      domain: data.domain ?? null,
      tx_hash: data.txHash ?? null,
    }).select().single();

    if (error) throw new Error(error.message);
    return node;
  },

  async getAllNodes(): Promise<MyceliumNode[]> {
    const { data, error } = await getServerClient()
      .from('nodes').select('*').order('claimed_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async getNodeByAddress(address: string): Promise<MyceliumNode | null> {
    const { data } = await getServerClient()
      .from('nodes').select('*').eq('agent_address', address).single();
    return data ?? null;
  },

  async getConnections(): Promise<Connection[]> {
    const { data, error } = await getServerClient()
      .from('connections').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async createConnection(nodeAId: string, nodeBId: string, txHash?: string): Promise<Connection> {
    const [a, b] = [nodeAId, nodeBId].sort();
    const { data, error } = await getServerClient()
      .from('connections').insert({ node_a_id: a, node_b_id: b, tx_hash: txHash ?? null })
      .select().single();
    if (error) throw new Error(error.message);
    return data;
  },

  async getTransactions(limit = 20): Promise<Transaction[]> {
    const { data, error } = await getServerClient()
      .from('transactions').select('*').order('created_at', { ascending: false }).limit(limit);
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async logTransaction(data: {
    fromNode?: string;
    toNode?: string;
    type: string;
    amount?: string;
    description?: string;
  }): Promise<void> {
    await getServerClient().from('transactions').insert({
      from_node: data.fromNode ?? null,
      to_node: data.toNode ?? null,
      type: data.type,
      amount: data.amount ?? null,
      description: data.description ?? null,
    });
  },

  async getStats() {
    const client = getServerClient();
    const { count: total } = await client.from('nodes').select('*', { count: 'exact', head: true });
    const { count: connections } = await client.from('connections').select('*', { count: 'exact', head: true });
    return { total: total ?? 0, connections: connections ?? 0, available: 400 - (total ?? 0) };
  },

  async getOccupiedCoords(): Promise<Set<string>> {
    const { data } = await getServerClient().from('nodes').select('col, row');
    return new Set((data ?? []).map((r: any) => `${r.col},${r.row}`));
  },
};
