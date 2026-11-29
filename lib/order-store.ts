import { isAddress } from "ethers";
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
  id: string;
  concept: string;
  amount_usdc: number | string;
  merchant_wallet: string;
  webhook_url: string | null;
  expires_at: string;
  status: string;
  tx_hash: string | null;
  payer_wallet: string | null;
  merchant_amount: number | string | null;
  fee_amount: number | string | null;
  chain_id: number | null;
  created_at: string;
  updated_at: string | null;
}

interface SupabaseLikeError {
  message?: string;
  details?: string | null;
  hint?: string | null;
  code?: string;
}

function logSupabaseError(error: SupabaseLikeError): void {
  console.error(
    "[Supabase paymaker_orders]",
    error.code ?? null,
    error.message ?? "Unknown Supabase error",
    error.details ?? null,
    error.hint ?? null
  );
}

function normalizeStatus(raw: string): OrderStatus {
  if (raw === "paid" || raw === "expired" || raw === "pending") return raw;
  return "pending";
}

function toIsoStringOrNow(raw: string | undefined): string {
  if (!raw) return new Date().toISOString();
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed)
    ? new Date(parsed).toISOString()
    : new Date().toISOString();
}

function deriveExpirationLabel(createdAt: string, expiresAt: string): string {
  const start = Date.parse(createdAt);
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return "24 horas";
  }
  const diffMs = end - start;
  const closest = EXPIRATION_OPTIONS.reduce((best, opt) =>
    Math.abs(opt.ms - diffMs) < Math.abs(best.ms - diffMs) ? opt : best
  );
  return closest.label;
}

function orderToUpsertPayload(order: PayMakerOrder) {
  const split = calculateSplit(order.amountUsdc);
  return {
    id: order.id.trim(),
    concept: order.concept.trim(),
    amount_usdc: Number(order.amountUsdc),
    merchant_wallet: order.merchantWallet.trim(),
    webhook_url: order.webhookUrl?.trim() || null,
    expires_at: toIsoStringOrNow(order.expiresAt),
    status: order.status,
    tx_hash: order.txHash?.trim() || null,
    payer_wallet: order.payerWallet?.trim() || null,
    merchant_amount: Number(split.merchantAmount),
    fee_amount: Number(split.feeAmount),
    chain_id: Number(SONEIUM_MINATO_CHAIN_ID),
  };
}

function rowToOrder(row: SupabaseOrderRow): PayMakerOrder {
  const id = String(row.id ?? "").trim();
  const amount =
    typeof row.amount_usdc === "string"
      ? parseFloat(row.amount_usdc)
      : Number(row.amount_usdc ?? 0);
  const status = normalizeStatus(row.status);

  return {
    id,
    amountUsdc: Number.isFinite(amount) ? amount : 0,
    concept: row.concept ?? "",
    merchantWallet: row.merchant_wallet ?? "",
    webhookUrl: row.webhook_url?.trim() || undefined,
    expirationLabel: deriveExpirationLabel(row.created_at, row.expires_at),
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    status,
    network:
      row.chain_id && row.chain_id !== SONEIUM_MINATO_CHAIN_ID
        ? `Chain ID ${row.chain_id}`
        : NETWORK_LABEL,
    txHash: row.tx_hash?.trim() || undefined,
    payerWallet: row.payer_wallet?.trim() || undefined,
    paidAt: status === "paid" ? row.updated_at || undefined : undefined,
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
    amountUsdc: Number(input.amountUsdc),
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
      txHash: paymentMeta.txHash?.trim() || undefined,
      paidAt: paymentMeta.paidAt ?? new Date().toISOString(),
      payerWallet: paymentMeta.payerWallet?.trim() || undefined,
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

    if (error) {
      logSupabaseError(error);
      return cached;
    }

    if (!data) {
      return cached;
    }

    const remoteOrders = (data as SupabaseOrderRow[])
      .map(rowToOrder)
      .filter((o) => Boolean(o.id));
    saveOrders(remoteOrders);
    return remoteOrders;
  } catch (err) {
    console.error("[Supabase:fetchOrders]", err);
    return cached;
  }
}

/**
 * Consulta una orden por id en public.paymaker_orders (Supabase) usando maybeSingle().
 * Si existe en localStorage pero no en Supabase, hace upsert para sincronizarla.
 */
export async function fetchOrderById(
  orderId: string
): Promise<PayMakerOrder | null> {
  const cleanId = orderId.trim();
  if (!cleanId) return null;
  const cached = findOrderById(loadOrders(), cleanId);
  if (!supabase) return cached;

  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("*")
      .eq("id", cleanId)
      .maybeSingle();

    if (error) {
      logSupabaseError(error);
      return cached;
    }

    if (!data) {
      if (cached) {
        const { error: upsertErr } = await supabase
          .from(TABLE_NAME)
          .upsert(orderToUpsertPayload(cached), { onConflict: "id" });
        if (upsertErr) {
          logSupabaseError(upsertErr);
        }
      }
      return cached;
    }

    const remoteOrder = rowToOrder(data as SupabaseOrderRow);
    const local = loadOrders();
    const merged = local.some((o) => o.id === remoteOrder.id)
      ? local.map((o) => (o.id === remoteOrder.id ? remoteOrder : o))
      : [remoteOrder, ...local];
    saveOrders(merged);
    return remoteOrder;
  } catch (err) {
    console.error("[Supabase:fetchOrderById]", err);
    return cached;
  }
}

/**
 * Crea una orden en public.paymaker_orders (Supabase) con ID correlativo (ord_1001, ord_1002, ...)
 * calculando el máximo entre Supabase y localStorage (con reintento seguro ante colisión)
 * y la cachea en localStorage.
 */
export async function createOrderRecord(
  currentOrders: PayMakerOrder[],
  input: CreateOrderInput
): Promise<{ order: PayMakerOrder; nextOrders: PayMakerOrder[] }> {
  const localOrders = loadOrders();
  let combinedOrders: PayMakerOrder[] = [...currentOrders, ...localOrders];

  if (supabase) {
    try {
      const { data: remoteIds, error: idsError } = await supabase
        .from(TABLE_NAME)
        .select("id");

      if (idsError) {
        logSupabaseError(idsError);
      } else if (Array.isArray(remoteIds)) {
        const remoteAsOrders = remoteIds.map(
          (r) => ({ id: String((r as { id: string }).id) }) as PayMakerOrder
        );
        combinedOrders = [...combinedOrders, ...remoteAsOrders];
      }
    } catch (err) {
      console.error("[Supabase:createOrderRecord:listIds]", err);
    }
  }

  let { order, nextOrders } = createOrder(combinedOrders, input);
  // Deduplicate nextOrders by id keeping newest first
  const seen = new Set<string>();
  nextOrders = nextOrders.filter((o) => {
    if (seen.has(o.id)) return false;
    seen.add(o.id);
    return true;
  });
  saveOrders(nextOrders);

  if (!supabase) {
    return { order, nextOrders };
  }

  // Intentar insert correlativo con fallback seguro si otro cliente tomó el mismo ID
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { error } = await supabase
        .from(TABLE_NAME)
        .insert(orderToUpsertPayload(order));

      if (!error) {
        return { order, nextOrders };
      }

      if (error.code === "23505") {
        // Colisión de ID: incrementar al siguiente correlativo y reintentar
        const bumpList = [{ ...order }, ...combinedOrders];
        const nextId = generateNextOrderId(bumpList);
        const bumpedOrder: PayMakerOrder = { ...order, id: nextId };
        nextOrders = [
          bumpedOrder,
          ...nextOrders.filter((o) => o.id !== order.id),
        ];
        order = bumpedOrder;
        combinedOrders = [bumpedOrder, ...combinedOrders];
        saveOrders(nextOrders);
        continue;
      }

      logSupabaseError(error);
      return { order, nextOrders };
    } catch (err) {
      console.error("[Supabase:createOrderRecord]", err);
      return { order, nextOrders };
    }
  }

  return { order, nextOrders };
}

/**
 * Verifica si un tx_hash ya está registrado en otra orden distinta en public.paymaker_orders
 * (y también en caché local como respaldo) para evitar reutilización de hashes.
 */
export async function isTxHashUsedElsewhere(
  txHash: string,
  currentOrderId: string
): Promise<boolean> {
  const cleanHash = txHash.trim();
  if (!cleanHash) return false;
  const normalized = cleanHash.toLowerCase();

  const localConflict = loadOrders().some(
    (o) => o.id !== currentOrderId && o.txHash?.toLowerCase() === normalized
  );
  if (localConflict) return true;

  if (!supabase) return false;

  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("id")
      .ilike("tx_hash", cleanHash)
      .neq("id", currentOrderId)
      .limit(1);

    if (error) {
      logSupabaseError(error);
      return false;
    }
    return Array.isArray(data) && data.length > 0;
  } catch (err) {
    console.error("[Supabase:isTxHashUsedElsewhere]", err);
    return false;
  }
}

/**
 * Marca una orden como liquidada en public.paymaker_orders (Supabase) con datos on-chain
 * únicamente si su estado previo sigue siendo 'pending' (o si solo existía en localStorage,
 * sincronizándola con upsert) y el tx_hash no fue usado en otra orden.
 */
export async function markOrderAsPaidRecord(
  order: PayMakerOrder,
  paymentMeta: { txHash: string; payerWallet: string; paidAt?: string }
): Promise<{
  updatedOrder: PayMakerOrder;
  nextOrders: PayMakerOrder[];
  updatedInDb: boolean;
  conflictReason?: string;
}> {
  const paidAt = paymentMeta.paidAt ?? new Date().toISOString();
  const cleanTxHash = paymentMeta.txHash?.trim() ?? "";
  const cleanPayerWallet = paymentMeta.payerWallet?.trim() ?? "";
  const split = calculateSplit(order.amountUsdc);

  const isValidTxHash = /^0x[0-9a-fA-F]{64}$/.test(cleanTxHash);
  const isValidPayer = isAddress(cleanPayerWallet);
  if (!isValidTxHash || !isValidPayer) {
    return {
      updatedOrder: order,
      nextOrders: loadOrders(),
      updatedInDb: false,
      conflictReason: "INVALID_PAYMENT_PROOF",
    };
  }

  const duplicateTx = await isTxHashUsedElsewhere(cleanTxHash, order.id);
  if (duplicateTx) {
    return {
      updatedOrder: order,
      nextOrders: loadOrders(),
      updatedInDb: false,
      conflictReason: "TX_ALREADY_USED",
    };
  }

  let updatedInDb = false;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .update({
          status: "paid",
          tx_hash: cleanTxHash,
          payer_wallet: cleanPayerWallet,
          merchant_amount: split.merchantAmount,
          fee_amount: split.feeAmount,
          chain_id: SONEIUM_MINATO_CHAIN_ID,
          updated_at: paidAt,
        })
        .eq("id", order.id)
        .eq("status", "pending")
        .select("id");

      if (error) {
        logSupabaseError(error);
      } else if (Array.isArray(data) && data.length > 0) {
        updatedInDb = true;
      } else if (Array.isArray(data) && data.length === 0) {
        // Verificar si la fila existía con otro estado o si solo existía en localStorage
        const { data: existingRow, error: checkErr } = await supabase
          .from(TABLE_NAME)
          .select("*")
          .eq("id", order.id)
          .maybeSingle();

        if (checkErr) {
          logSupabaseError(checkErr);
        } else if (existingRow) {
          return {
            updatedOrder: rowToOrder(existingRow as SupabaseOrderRow),
            nextOrders: loadOrders(),
            updatedInDb: false,
            conflictReason: "ORDER_NOT_PENDING",
          };
        } else {
          // No existía en Supabase (solo en localStorage): hacer upsert ya liquidada
          const paidOrder: PayMakerOrder = {
            ...order,
            status: "paid",
            txHash: cleanTxHash ?? undefined,
            payerWallet: cleanPayerWallet ?? undefined,
            paidAt,
          };
          const { error: upsertErr } = await supabase
            .from(TABLE_NAME)
            .upsert(orderToUpsertPayload(paidOrder), { onConflict: "id" });

          if (upsertErr) {
            logSupabaseError(upsertErr);
          } else {
            updatedInDb = true;
          }
        }
      }
    } catch (err) {
      console.error("[Supabase:markOrderAsPaidRecord]", err);
    }
  }

  const local = loadOrders();
  const hasInLocal = local.some((o) => o.id === order.id);
  const baseList = hasInLocal ? local : [order, ...local];
  const { updatedOrder, nextOrders } = markOrderAsPaid(baseList, order.id, {
    txHash: cleanTxHash,
    payerWallet: cleanPayerWallet,
    paidAt,
  });

  const finalOrder: PayMakerOrder = updatedOrder ?? {
    ...order,
    status: "paid",
    txHash: cleanTxHash,
    payerWallet: cleanPayerWallet,
    paidAt,
  };

  return { updatedOrder: finalOrder, nextOrders, updatedInDb };
}
