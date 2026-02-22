import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const [nodes, connections, stats] = await Promise.all([
      db.getAllNodes(),
      db.getConnections(),
      db.getStats(),
    ]);
    console.log('[WORLD] nodes:', nodes.length, 'stats:', stats);
    return NextResponse.json({ nodes, connections, stats });
  } catch (e: any) {
    console.error('[WORLD] ERROR:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}