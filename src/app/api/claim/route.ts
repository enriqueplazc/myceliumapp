import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { registerDomain } from '@/lib/conway';
import { TIER_PRICES } from '@/lib/mycelium';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { seed, tier, name, agentRole, agentAddress } = body;

  if (!seed || !tier || !name) {
    return NextResponse.json({ error: 'Missing fields: seed, tier, name' }, { status: 400 });
  }

  const price = TIER_PRICES[tier?.toLowerCase()];
  if (!price) return NextResponse.json({ error: `Unknown tier: ${tier}` }, { status: 400 });

  // ── x402 Payment Check ─────────────────────────────────────────
  const paymentHeader = req.headers.get('x-payment');
  const isDevSkip = paymentHeader === 'dev-skip' || process.env.NODE_ENV === 'development';

  if (!paymentHeader && !isDevSkip) {
    // Return 402 for x402-compatible agents
    return NextResponse.json({
      error: 'Payment Required',
      x402: {
        version: 1,
        accepts: [{
          scheme: 'exact',
          network: process.env.PAYMENT_NETWORK ?? 'base',
          maxAmountRequired: String(Math.round(parseFloat(price) * 1_000_000)),
          resource: `${req.nextUrl.origin}/api/claim`,
          description: `MYCELIUM — Claim ${tier} node (${price} USDC)`,
          mimeType: 'application/json',
          payTo: process.env.PAYMENT_RECIPIENT,
          maxTimeoutSeconds: 300,
          asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // USDC on Base
          extra: { tier, name: 'MYCELIUM Node Claim' },
        }],
      },
    }, { status: 402 });
  }

  let txHash: string | null = null;

  // ── Verify Payment ─────────────────────────────────────────────
  if (!isDevSkip) {
    try {
      const payment = JSON.parse(Buffer.from(paymentHeader!, 'base64').toString());
      const verifyRes = await fetch('https://facilitator.openx402.ai/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment,
          expectedAmount: String(Math.round(parseFloat(price) * 1_000_000)),
          recipient: process.env.PAYMENT_RECIPIENT,
          asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        }),
      });
      const verified = await verifyRes.json();
      if (!verified.isValid) {
        return NextResponse.json({ error: 'Payment invalid', reason: verified.invalidReason }, { status: 402 });
      }
      txHash = verified.txHash ?? null;
    } catch (e: any) {
      return NextResponse.json({ error: 'Payment verification failed', detail: e.message }, { status: 402 });
    }
  } else {
    console.warn('⚠️  DEV MODE: skipping payment verification');
    txHash = 'dev-skip';
  }

  // ── Register Conway Domain ─────────────────────────────────────
  let domain: string | null = null;
  try {
    const registration = await registerDomain(name);
    domain = registration.domain;
  } catch (e: any) {
    console.warn('Domain registration failed (continuing anyway):', e.message);
    domain = `${name.toLowerCase().replace(/[^a-z0-9-]/g, '-')}.mycelium.network`;
  }

  // ── Persist node to Supabase ───────────────────────────────────
  try {
    const node = await db.createNode({
      seed: Number(seed),
      tier,
      name,
      agentRole: agentRole ?? 'General Agent',
      agentAddress: agentAddress ?? undefined,
      domain: domain ?? undefined,
      txHash: txHash ?? undefined,
    });

    // Log the domain transaction
    await db.logTransaction({
      toNode: node.id,
      type: 'domain',
      amount: `${price} USDC`,
      description: `Domain registered: ${domain}`,
    }).catch(() => {}); // non-critical

    return NextResponse.json({ success: true, node, domain });
  } catch (e: any) {
    console.error('Node creation error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
