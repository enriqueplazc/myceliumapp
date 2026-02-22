import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const [nodes, connections, stats] = await Promise.all([
      db.getAllNodes(),
      db.getConnections(),
      db.getStats(),
    ]);
    return NextResponse.json({ nodes, connections, stats });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
