import { ExpirationOption, PayMakerOrder, SplitBreakdown } from "./types";

export const NETWORK_LABEL = "Soneium Minato Testnet · Chain ID 1946";
export const FEE_RATE = 0.01; // 1% comisión PayMaker
export const MERCHANT_RATE = 0.99; // 99% comercio

export const EXPIRATION_OPTIONS: {
  value: ExpirationOption;
  label: string;
  ms: number;
}[] = [
  { value: "15m", label: "15 minutos", ms: 15 * 60 * 1000 },
  { value: "1h", label: "1 hora", ms: 60 * 60 * 1000 },
  { value: "24h", label: "24 horas", ms: 24 * 60 * 60 * 1000 },
  { value: "7d", label: "7 días", ms: 7 * 24 * 60 * 60 * 1000 },
];

export function calculateSplit(amountUsdc: number): SplitBreakdown {
  const safeAmount =
    Number.isFinite(amountUsdc) && amountUsdc > 0 ? amountUsdc : 0;
  const feeAmount = Math.round(safeAmount * FEE_RATE * 100) / 100;
  const merchantAmount = Math.round((safeAmount - feeAmount) * 100) / 100;
  return {
    total: safeAmount,
    merchantAmount,
    feeAmount,
    merchantPercent: 99,
    feePercent: 1,
  };
}

export function formatUsdc(amount: number, locale: "es" | "en" = "es"): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function truncateAddress(address: string, start = 6, end = 4): string {
  if (!address) return "—";
  if (address.length <= start + end + 3) return address;
  return `${address.slice(0, start)}...${address.slice(-end)}`;
}

export function formatDateTime(iso?: string, locale: "es" | "en" = "es"): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function isOrderExpired(
  order: Pick<PayMakerOrder, "status" | "expiresAt">,
  nowMs = Date.now()
): boolean {
  if (order.status === "expired") return true;
  const expiresMs = Date.parse(order.expiresAt);
  return Number.isFinite(expiresMs) && expiresMs < nowMs;
}

export function generateNextOrderId(existingOrders: PayMakerOrder[]): string {
  const existingIds = new Set(existingOrders.map((o) => o.id));
  for (let i = 0; i < 10; i++) {
    const tsPart = Date.now().toString(36).slice(-5);
    const randPart = Math.random().toString(36).slice(2, 6);
    const candidate = `ord_${tsPart}${randPart}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `ord_${Date.now().toString(36)}`;
}
