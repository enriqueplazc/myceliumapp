// ─────────────────────────────────────────────────────────────────
// Conway Domains — Register agent domains automatically
// Docs:  https://docs.conway.tech/domains
// API:   https://api.conway.domains
// Skill: https://conway.domains/skills.md
//
// HOW IT WORKS:
// Conway uses x402 protocol for payments. The flow is:
//   1. POST /domains/register → 402 response with { amount, payTo, asset }
//   2. Sign EIP-3009 transferWithAuthorization with CONWAY_WALLET_PRIVATE_KEY
//   3. POST /domains/register again with X-PAYMENT header → domain registered
//
// The CONWAY_API_KEY (from npx conway-terminal) is used for auth.
// The wallet private key signs the USDC payment on Base.
//
// FUNDING: Deposit USDC on Base to your wallet at https://app.conway.tech
// ─────────────────────────────────────────────────────────────────

import { createWalletClient, http, parseUnits, encodeFunctionData } from 'viem';
import { base } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

const CONWAY_API_KEY  = process.env.CONWAY_API_KEY!;
const CONWAY_BASE     = 'https://api.conway.domains';
const USDC_BASE       = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'; // USDC on Base

export interface DomainRegistration {
  domain:     string;
  txHash:     string;
  status:     'registered' | 'pending' | 'failed';
  expiresAt?: string;
}

// ── helpers ────────────────────────────────────────────────────────

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Sign an EIP-3009 transferWithAuthorization for gasless USDC payment.
 * This is what x402 uses under the hood.
 */
async function signX402Payment(paymentReq: {
  amount: string;
  payTo:  string;
  asset:  string;
  network: string;
}): Promise<string | null> {
  const privateKey = process.env.CONWAY_WALLET_PRIVATE_KEY as `0x${string}` | undefined;
  if (!privateKey) {
    console.warn('[Conway] CONWAY_WALLET_PRIVATE_KEY not set — cannot sign payment');
    return null;
  }

  try {
    const account = privateKeyToAccount(privateKey);
    const amount  = BigInt(paymentReq.amount); // already in USDC base units (6 decimals)
    const nonce   = `0x${crypto.randomUUID().replace(/-/g, '')}` as `0x${string}`;
    const now     = Math.floor(Date.now() / 1000);
    const expiry  = now + 300; // 5 min

    // EIP-712 domain for USDC on Base
    const domain = {
      name:              'USD Coin',
      version:           '2',
      chainId:           8453,
      verifyingContract: USDC_BASE as `0x${string}`,
    };

    const types = {
      TransferWithAuthorization: [
        { name: 'from',        type: 'address' },
        { name: 'to',          type: 'address' },
        { name: 'value',       type: 'uint256' },
        { name: 'validAfter',  type: 'uint256' },
        { name: 'validBefore', type: 'uint256' },
        { name: 'nonce',       type: 'bytes32' },
      ],
    };

    const message = {
      from:        account.address,
      to:          paymentReq.payTo as `0x${string}`,
      value:       amount,
      validAfter:  BigInt(now - 60),
      validBefore: BigInt(expiry),
      nonce,
    };

    const signature = await account.signTypedData({ domain, types, primaryType: 'TransferWithAuthorization', message });

    // Build x402 payment payload
    const payment = {
      scheme:  'exact',
      network: 'eip155:8453',
      payload: {
        signature,
        authorization: {
          from:        account.address,
          to:          paymentReq.payTo,
          value:       amount.toString(),
          validAfter:  (now - 60).toString(),
          validBefore: expiry.toString(),
          nonce,
        },
      },
    };

    return Buffer.from(JSON.stringify(payment)).toString('base64');
  } catch (e: any) {
    console.error('[Conway] Payment signing failed:', e.message);
    return null;
  }
}

// ── public API ─────────────────────────────────────────────────────

/**
 * Check if a domain name is available.
 */
export async function checkDomainAvailability(name: string): Promise<boolean> {
  const domain = `${slugify(name)}.mycelliumagi.xyz`;
  try {
    const res = await fetch(
      `${CONWAY_BASE}/domains/check?domains=${encodeURIComponent(domain)}`,
      { headers: { 'Authorization': `Bearer ${CONWAY_API_KEY}` } }
    );
    if (!res.ok) return true;
    const data = await res.json();
    const found = Array.isArray(data) ? data.find((d: any) => d.domain === domain) : data;
    return found?.available ?? true;
  } catch {
    return true;
  }
}

/**
 * Register a domain via Conway Domains with automatic x402 payment.
 *
 * Requires CONWAY_WALLET_PRIVATE_KEY in .env.local (from ~/.conway/wallet.json)
 * and USDC on Base in that wallet.
 *
 * The node is always created in Supabase even if domain registration fails.
 */
export async function registerDomain(name: string): Promise<DomainRegistration> {
  const domain = `${slugify(name)}.mycelliumagi.xyz`;

  // Dev mode mock — only if no real private key
  if (!process.env.CONWAY_WALLET_PRIVATE_KEY && process.env.NODE_ENV === 'development') {
    console.log(`[DEV] Mocking domain: ${domain}`);
    return { domain, txHash: 'dev-mock', status: 'registered' };
  }

  const body = JSON.stringify({ domain, years: 1, privacy: true });
  const headers: Record<string, string> = {
    'Content-Type':  'application/json',
    'Authorization': `Bearer ${CONWAY_API_KEY}`,
  };

  try {
    // ── Step 1: Initial request — expect 402 with payment details ──
    const res1 = await fetch(`${CONWAY_BASE}/domains/register`, {
      method: 'POST', headers, body,
    });

    if (res1.status === 402) {
      const paymentReq = await res1.json();
      console.log('[Conway] Payment required:', paymentReq?.accepts?.[0]);

      const accept = paymentReq?.accepts?.[0];
      if (!accept) {
        console.warn('[Conway] No payment options in 402 response');
        return { domain, txHash: 'pending-payment', status: 'pending' };
      }

      // ── Step 2: Sign the payment ───────────────────────────────
      const paymentHeader = await signX402Payment({
        amount:  accept.maxAmountRequired,
        payTo:   accept.payTo,
        asset:   accept.asset,
        network: accept.network,
      });

      if (!paymentHeader) {
        console.warn('[Conway] Could not sign payment — add CONWAY_WALLET_PRIVATE_KEY to .env.local');
        return { domain, txHash: 'pending-payment', status: 'pending' };
      }

      // ── Step 3: Retry with payment header ─────────────────────
      const res2 = await fetch(`${CONWAY_BASE}/domains/register`, {
        method: 'POST',
        headers: { ...headers, 'X-PAYMENT': paymentHeader },
        body,
      });

      if (!res2.ok) {
        const err = await res2.json().catch(() => ({ message: res2.statusText }));
        console.error('[Conway] Registration failed after payment:', err);
        return { domain, txHash: 'failed', status: 'failed' };
      }

      const data = await res2.json();
      console.log(`[Conway] ✅ Domain registered: ${domain}`);
      return {
        domain,
        txHash:    data.transactionId ?? data.tx_hash ?? data.txHash ?? 'ok',
        status:    'registered',
        expiresAt: data.expiresAt ?? data.expires_at,
      };
    }

    // Direct success (no payment needed — e.g. free subdomain)
    if (res1.ok) {
      const data = await res1.json();
      return {
        domain,
        txHash:    data.transactionId ?? data.tx_hash ?? 'ok',
        status:    'registered',
        expiresAt: data.expiresAt,
      };
    }

    const err = await res1.json().catch(() => ({ message: res1.statusText }));
    console.error('[Conway] Registration failed:', err);
    return { domain, txHash: 'failed', status: 'failed' };

  } catch (e: any) {
    console.error('[Conway] Network error:', e.message);
    return { domain, txHash: 'error', status: 'failed' };
  }
}

/**
 * List all domains registered to this Conway account.
 */
export async function listDomains(): Promise<any[]> {
  try {
    const res = await fetch(`${CONWAY_BASE}/domains`, {
      headers: { 'Authorization': `Bearer ${CONWAY_API_KEY}` },
    });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}
