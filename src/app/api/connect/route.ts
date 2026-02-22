import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const CONNECTION_PRICE = '2'; // USDC

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { nodeAId, nodeBId } = body;

  if (!nodeAId || !nodeBId) {
    return NextResponse.json({ error: 'Missing fields: nodeAId, nodeBId' }, { status: 400 });
  }

  if (nodeAId === nodeBId) {
    return NextResponse.json({ error: 'Cannot connect a node to itself' }, { status: 400 });
  }

  const paymentHeader = req.headers.get('x-payment');
  const isDevSkip = paymentHeader === 'dev-skip' || process.env.NODE_ENV === 'development';

  if (!paymentHeader && !isDevSkip) {
    return NextResponse.json({
      error: 'Payment Required',
      x402: {
        version: 1,
        accepts: [{
          scheme: 'exact',
          network: process.env.PAYMENT_NETWORK ?? 'base',
          maxAmountRequired: String(Math.round(parseFloat(CONNECTION_PRICE) * 1_000_000)),
          resource: `${req.nextUrl.origin}/api/connect`,
          description: `MYCELIUM — Connect nodes (${CONNECTION_PRICE} USDC)`,
          mimeType: 'application/json',
          payTo: process.env.PAYMENT_RECIPIENT,
          maxTimeoutSeconds: 300,
          asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        }],
      },
    }, { status: 402 });
  }

  try {
    const connection = await db.createConnection(nodeAId, nodeBId, isDevSkip ? 'dev-skip' : undefined);
    return NextResponse.json({ success: true, connection });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
