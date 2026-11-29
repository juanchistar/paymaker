import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";
import { calculateSplit } from "@/lib/orders";
import { supabase } from "@/lib/supabase";
import { SONEIUM_MINATO_CHAIN_ID } from "@/lib/tokens";

interface DispatchBody {
  orderId?: unknown;
  txHash?: unknown;
}

interface PayMakerOrderRow {
  id: string;
  amount_usdc: number | string;
  concept: string;
  merchant_wallet: string;
  webhook_url: string | null;
  status: string;
  chain_id: number | null;
  tx_hash: string | null;
  payer_wallet: string | null;
  merchant_amount: number | string | null;
  fee_amount: number | string | null;
  updated_at: string | null;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (normalized.startsWith("::ffff:")) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }

  const version = net.isIP(normalized);
  if (version === 4) {
    const parts = normalized.split(".").map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;

    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (version === 6) {
    if (normalized === "::1" || normalized === "::") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // fc00::/7 ULA
    if (
      normalized.startsWith("fe8") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb")
    ) {
      return true; // fe80::/10 link-local
    }
    return false;
  }

  return true;
}

async function validateWebhookUrl(rawUrl: string): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return null;
  }

  if (net.isIP(hostname) !== 0) {
    return isPrivateOrReservedIp(hostname) ? null : parsed;
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) return null;
    for (const record of records) {
      if (isPrivateOrReservedIp(record.address)) {
        return null;
      }
    }
  } catch {
    return null;
  }

  return parsed;
}

export async function POST(req: NextRequest) {
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  let body: DispatchBody;
  try {
    body = (await req.json()) as DispatchBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const requestedTxHash =
    typeof body.txHash === "string" ? body.txHash.trim() : "";

  if (!orderId) {
    return NextResponse.json(
      { ok: false, error: "Missing orderId." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("paymaker_orders")
    .select(
      "id, amount_usdc, concept, merchant_wallet, webhook_url, status, chain_id, tx_hash, payer_wallet, merchant_amount, fee_amount, updated_at"
    )
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    console.error("[Supabase:webhooks/dispatch]", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    return NextResponse.json(
      { ok: false, error: "Error querying order." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { ok: false, error: "Order not found." },
      { status: 404 }
    );
  }

  const row = data as PayMakerOrderRow;

  if (row.status !== "paid") {
    return NextResponse.json(
      { ok: false, error: "Order is not in paid status." },
      { status: 409 }
    );
  }

  const txHash = (row.tx_hash || "").trim();
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
    return NextResponse.json(
      { ok: false, error: "Order does not have a valid tx_hash." },
      { status: 409 }
    );
  }

  if (
    requestedTxHash &&
    requestedTxHash.toLowerCase() !== txHash.toLowerCase()
  ) {
    return NextResponse.json(
      { ok: false, error: "txHash does not match settled order." },
      { status: 409 }
    );
  }

  if (!row.webhook_url) {
    return NextResponse.json({
      ok: true,
      dispatched: false,
      reason: "No webhook_url configured for this order.",
    });
  }

  const safeUrl = await validateWebhookUrl(row.webhook_url);
  if (!safeUrl) {
    return NextResponse.json(
      { ok: false, error: "Invalid or blocked webhook_url." },
      { status: 400 }
    );
  }

  const amountUsdc = Number(row.amount_usdc ?? 0);
  const fallbackSplit = calculateSplit(amountUsdc);
  const merchantAmount =
    row.merchant_amount !== null && row.merchant_amount !== undefined
      ? Number(row.merchant_amount)
      : fallbackSplit.merchantAmount;
  const feeAmount =
    row.fee_amount !== null && row.fee_amount !== undefined
      ? Number(row.fee_amount)
      : fallbackSplit.feeAmount;

  const payload = {
    event: "order.paid",
    orderId: row.id,
    concept: row.concept,
    amountUsdc,
    merchantAmount,
    feeAmount,
    merchantWallet: row.merchant_wallet,
    payerWallet: row.payer_wallet ?? null,
    txHash,
    chainId: row.chain_id ?? SONEIUM_MINATO_CHAIN_ID,
    paidAt: row.updated_at ?? new Date().toISOString(),
  };

  try {
    const response = await fetch(safeUrl.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-PayMaker-Event": "order.paid",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
      redirect: "manual",
    });

    return NextResponse.json({
      ok: response.ok,
      dispatched: true,
      status: response.status,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        dispatched: true,
        error:
          err instanceof Error ? err.message : "Webhook delivery failed.",
      },
      { status: 502 }
    );
  }
}
