import {
  EXPIRATION_OPTIONS,
  NETWORK_LABEL,
  generateNextOrderId,
} from "./orders";
import { ExpirationOption, PayMakerOrder } from "./types";

const STORAGE_KEY = "paymaker_orders_minato_v3";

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
  paymentMeta: { txHash: string; payerWallet: string }
): { updatedOrder?: PayMakerOrder; nextOrders: PayMakerOrder[] } {
  let updatedOrder: PayMakerOrder | undefined;
  const nextOrders = currentOrders.map((order) => {
    if (order.id !== orderId) return order;
    updatedOrder = {
      ...order,
      status: "paid",
      txHash: paymentMeta.txHash,
      paidAt: new Date().toISOString(),
      payerWallet: paymentMeta.payerWallet,
      webhookDelivered: Boolean(order.webhookUrl),
    };
    return updatedOrder;
  });

  saveOrders(nextOrders);
  return { updatedOrder, nextOrders };
}

export function findOrderById(
  orders: PayMakerOrder[],
  orderId: string
): PayMakerOrder | null {
  return orders.find((o) => o.id === orderId) ?? null;
}
