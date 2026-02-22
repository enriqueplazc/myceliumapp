import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get('address');
  if (!address) return NextResponse.json({ error: 'Missing address' }, { status: 400 });

  try {
    const node = await db.getNodeByAddress(address);
    return NextResponse.json({ node });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
