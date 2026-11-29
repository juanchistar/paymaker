import {
  EXPIRATION_OPTIONS,
  NETWORK_LABEL,
  calculateSplit,
  generateNextOrderId,
} from "./orders";
import { supabase } from "./supabase";
import { SONEIUM_MINATO_CHAIN_ID } from "./tokens";
import { ExpirationOption, OrderStatus, PayMakerOrder } from "./types";

const STORAGE_KEY = "paymaker_orders_minato_v3";
const TABLE_NAME = "paymaker_orders";

interface SupabaseOrderRow {
  order_id?: string;
  id?: string;
  amount_usdc: number | string;
  concept: string;
  merchant_wallet: string;
  webhook_url?: string | null;
  expiration_label?: string | null;
  expires_at: string;
  created_at: string;
  status: string;
  network?: string | null;
  chain_id?: number | null;
  tx_hash?: string | null;
  payer_wallet?: string | null;
  merchant_amount?: number | string | null;
  fee_amount?: number | string | null;
  paid_at?: string | null;
}

function normalizeStatus(raw: string): OrderStatus {
  if (raw === "paid" || raw === "expired" || raw === "pending") return raw;
  return "pending";
}

function rowToOrder(row: SupabaseOrderRow): PayMakerOrder {
  const id = String(row.order_id ?? row.id ?? "");
  const amount =
    typeof row.amount_usdc === "string"
      ? parseFloat(row.amount_usdc)
      : Number(row.amount_usdc ?? 0);

  return {
    id,
    amountUsdc: Number.isFinite(amount) ? amount : 0,
    concept: row.concept ?? "",
    merchantWallet: row.merchant_wallet ?? "",
    webhookUrl: row.webhook_url || undefined,
    expirationLabel: row.expiration_label || "24 horas",
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    status: normalizeStatus(row.status),
    network: row.network || NETWORK_LABEL,
    txHash: row.tx_hash || undefined,
    payerWallet: row.payer_wallet || undefined,
    paidAt: row.paid_at || undefined,
  };
}

export function loadOrders(): PayMakerOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PayMakerOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrders(orders: PayMakerOrder[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

export function findOrderById(
  orders: PayMakerOrder[],
  orderId: string
): PayMakerOrder | null {
  return orders.find((o) => o.id === orderId) ?? null;
}

export interface CreateOrderInput {
  amountUsdc: number;
  concept: string;
  merchantWallet: string;
  webhookUrl?: string;
  expiration: ExpirationOption;
}

export function createOrder(
  currentOrders: PayMakerOrder[],
  input: CreateOrderInput
): { order: PayMakerOrder; nextOrders: PayMakerOrder[] } {
  const expConfig =
    EXPIRATION_OPTIONS.find((opt) => opt.value === input.expiration) ??
    EXPIRATION_OPTIONS[2];
  const now = new Date();
  const expiresAt = new Date(now.getTime() + expConfig.ms);

  const order: PayMakerOrder = {
    id: generateNextOrderId(currentOrders),
    amountUsdc: input.amountUsdc,
    concept: input.concept.trim(),
    merchantWallet: input.merchantWallet.trim(),
    webhookUrl: input.webhookUrl?.trim() || undefined,
    expirationLabel: expConfig.label,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    status: "pending",
    network: NETWORK_LABEL,
  };

  const nextOrders = [order, ...currentOrders];
  saveOrders(nextOrders);
  return { order, nextOrders };
}

export function markOrderAsPaid(
  currentOrders: PayMakerOrder[],
  orderId: string,
  paymentMeta: { txHash: string; payerWallet: string; paidAt?: string }
): { updatedOrder?: PayMakerOrder; nextOrders: PayMakerOrder[] } {
  let updatedOrder: PayMakerOrder | undefined;
  const nextOrders = currentOrders.map((order) => {
    if (order.id !== orderId) return order;
    updatedOrder = {
      ...order,
      status: "paid",
      txHash: paymentMeta.txHash,
      paidAt: paymentMeta.paidAt ?? new Date().toISOString(),
      payerWallet: paymentMeta.payerWallet,
    };
    return updatedOrder;
  });

  saveOrders(nextOrders);
  return { updatedOrder, nextOrders };
}

/**
 * Obtiene todas las órdenes desde public.paymaker_orders en Supabase.
 * Si Supabase no está configurado o falla la conexión, usa localStorage como fallback.
 */
export async function fetchOrders(): Promise<PayMakerOrder[]> {
  const cached = loadOrders();
  if (!supabase) return cached;

  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return cached;
    }

    const remoteOrders = (data as SupabaseOrderRow[])
      .map(rowToOrder)
      .filter((o) => Boolean(o.id));
    saveOrders(remoteOrders);
    return remoteOrders;
  } catch {
    return cached;
  }
}

/**
 * Consulta una orden por orderId desde public.paymaker_orders en Supabase,
 * con fallback a localStorage si no hay conexión o configuración.
 */
export async function fetchOrderById(
  orderId: string
): Promise<PayMakerOrder | null> {
  if (!orderId) return null;
  const cached = findOrderById(loadOrders(), orderId);
  if (!supabase) return cached;

  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();

    if (error || !data) {
      return cached;
    }

    const remoteOrder = rowToOrder(data as SupabaseOrderRow);
    const local = loadOrders();
    const merged = local.some((o) => o.id === remoteOrder.id)
      ? local.map((o) => (o.id === remoteOrder.id ? remoteOrder : o))
      : [remoteOrder, ...local];
    saveOrders(merged);
    return remoteOrder;
  } catch {
    return cached;
  }
}

/**
 * Crea una orden en public.paymaker_orders (Supabase) y la cachea en localStorage.
 */
export async function createOrderRecord(
  currentOrders: PayMakerOrder[],
  input: CreateOrderInput
): Promise<{ order: PayMakerOrder; nextOrders: PayMakerOrder[] }> {
  const { order, nextOrders } = createOrder(currentOrders, input);
  if (!supabase) {
    return { order, nextOrders };
  }

  const split = calculateSplit(order.amountUsdc);
  try {
    const { error } = await supabase.from(TABLE_NAME).insert({
      order_id: order.id,
      amount_usdc: order.amountUsdc,
      concept: order.concept,
      merchant_wallet: order.merchantWallet,
      webhook_url: order.webhookUrl ?? null,
      expiration_label: order.expirationLabel,
      expires_at: order.expiresAt,
      created_at: order.createdAt,
      status: order.status,
      network: order.network,
      chain_id: SONEIUM_MINATO_CHAIN_ID,
      merchant_amount: split.merchantAmount,
      fee_amount: split.feeAmount,
    });

    if (error) {
      // Mantiene la orden en caché local sin interrumpir el flujo si Supabase rechaza el insert
      return { order, nextOrders };
    }
  } catch {
    // Fallback silencioso a caché local
  }

  return { order, nextOrders };
}

/**
 * Marca una orden como liquidada en public.paymaker_orders (Supabase) con datos on-chain
 * y actualiza la caché local.
 */
export async function markOrderAsPaidRecord(
  order: PayMakerOrder,
  paymentMeta: { txHash: string; payerWallet: string; paidAt?: string }
): Promise<{ updatedOrder: PayMakerOrder; nextOrders: PayMakerOrder[] }> {
  const paidAt = paymentMeta.paidAt ?? new Date().toISOString();
  const split = calculateSplit(order.amountUsdc);

  const local = loadOrders();
  const hasInLocal = local.some((o) => o.id === order.id);
  const baseList = hasInLocal ? local : [order, ...local];
  const { updatedOrder, nextOrders } = markOrderAsPaid(baseList, order.id, {
    txHash: paymentMeta.txHash,
    payerWallet: paymentMeta.payerWallet,
    paidAt,
  });

  const finalOrder: PayMakerOrder = updatedOrder ?? {
    ...order,
    status: "paid",
    txHash: paymentMeta.txHash,
    payerWallet: paymentMeta.payerWallet,
    paidAt,
  };

  if (supabase) {
    try {
      await supabase
        .from(TABLE_NAME)
        .update({
          status: "paid",
          tx_hash: finalOrder.txHash ?? null,
          payer_wallet: finalOrder.payerWallet ?? null,
          merchant_amount: split.merchantAmount,
          fee_amount: split.feeAmount,
          chain_id: SONEIUM_MINATO_CHAIN_ID,
          paid_at: finalOrder.paidAt ?? paidAt,
        })
        .eq("order_id", order.id);
    } catch {
      // Conserva el estado en localStorage si falla la red
    }
  }

  return { updatedOrder: finalOrder, nextOrders };
}
