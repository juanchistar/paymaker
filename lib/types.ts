export type OrderStatus = "pending" | "paid" | "expired";

export type ExpirationOption = "15m" | "1h" | "24h" | "7d";

export interface PayMakerOrder {
  id: string;
  amountUsdc: number;
  concept: string;
  merchantWallet: string;
  webhookUrl?: string;
  expirationLabel: string;
  expiresAt: string; // ISO string
  createdAt: string; // ISO string
  status: OrderStatus;
  network: string;
  txHash?: string;
  paidAt?: string;
  payerWallet?: string;
  webhookDelivered?: boolean;
}

export interface SplitBreakdown {
  total: number;
  merchantAmount: number;
  feeAmount: number;
  merchantPercent: number;
  feePercent: number;
}
