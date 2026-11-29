import { Contract, EventLog, JsonRpcProvider } from "ethers";
import {
  PAYMAKER_ROUTER_ABI,
  SONEIUM_MINATO_RPC_URL,
  getRouterAddress,
  toOrderIdBytes32,
} from "./tokens";
import { PayMakerOrder } from "./types";

export interface OnChainOrderVerification {
  isPaid: boolean;
  txHash?: string;
  payerWallet?: string;
  paidAt?: string;
}

function getReadOnlyProvider(): JsonRpcProvider {
  return new JsonRpcProvider(SONEIUM_MINATO_RPC_URL);
}

/**
 * Consulta directamente el contrato PayMakerRouter en Soneium Minato vía RPC
 * para verificar si una orden fue liquidada on-chain y recuperar su evento OrderPaid.
 */
export async function verifyOrderOnChain(
  orderId: string
): Promise<OnChainOrderVerification> {
  const routerAddress = getRouterAddress();
  if (!routerAddress || !orderId) {
    return { isPaid: false };
  }

  try {
    const provider = getReadOnlyProvider();
    const router = new Contract(routerAddress, PAYMAKER_ROUTER_ABI, provider);
    const orderIdBytes32 = toOrderIdBytes32(orderId);

    const isPaid: boolean = await router.paidOrders(orderIdBytes32);
    if (!isPaid) {
      return { isPaid: false };
    }

    // Buscar el log OrderPaid(orderIdBytes32, ...) para obtener txHash y pagador reales
    try {
      const latestBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, latestBlock - 200_000);
      const filter = router.filters.OrderPaid(orderIdBytes32);
      const logs = await router.queryFilter(filter, fromBlock, latestBlock);
      const latestLog = logs[logs.length - 1];

      if (latestLog) {
        let paidAt: string | undefined;
        try {
          const block = await provider.getBlock(latestLog.blockNumber);
          if (block?.timestamp) {
            paidAt = new Date(block.timestamp * 1000).toISOString();
          }
        } catch {
          // Timestamp opcional si el RPC limita getBlock
        }

        const payerWallet =
          latestLog instanceof EventLog && typeof latestLog.args?.payer === "string"
            ? latestLog.args.payer
            : undefined;

        return {
          isPaid: true,
          txHash: latestLog.transactionHash,
          payerWallet,
          paidAt,
        };
      }
    } catch {
      // Si el rango de logs falla en el RPC, igual confirmamos isPaid = true por estado del contrato
    }

    return { isPaid: true };
  } catch {
    return { isPaid: false };
  }
}

/**
 * Verifica directamente vía RPC de Soneium Minato (Chain ID 1946) que un txHash
 * exista en la red, haya tenido éxito (status === 1) y corresponda al router esperado.
 */
export async function verifyTxReceiptOnMinato(
  txHash: string,
  expectedRouterAddress?: string
): Promise<{ valid: boolean; reason?: string }> {
  if (!txHash) {
    return { valid: false, reason: "Missing transaction hash." };
  }

  try {
    const provider = getReadOnlyProvider();
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return {
        valid: false,
        reason: "Transaction receipt not found on Soneium Minato.",
      };
    }
    if (receipt.status !== 1) {
      return {
        valid: false,
        reason: "Transaction reverted on Soneium Minato.",
      };
    }
    if (
      expectedRouterAddress &&
      receipt.to &&
      receipt.to.toLowerCase() !== expectedRouterAddress.toLowerCase()
    ) {
      return {
        valid: false,
        reason: "Transaction target does not match PayMakerRouter.",
      };
    }
    return { valid: true };
  } catch {
    return {
      valid: false,
      reason: "Could not verify transaction receipt on Soneium Minato RPC.",
    };
  }
}

/**
 * Reconcilia el listado de órdenes contra el estado real de PayMakerRouter en Soneium Minato
 * y actualiza expiración real por timestamp sin mutar liquidaciones ficticias.
 */
export async function syncOrdersWithChain(
  orders: PayMakerOrder[]
): Promise<PayMakerOrder[]> {
  if (orders.length === 0) return [];
  const nowMs = Date.now();

  const reconciled = await Promise.all(
    orders.map(async (order) => {
      const verification = await verifyOrderOnChain(order.id);
      if (verification.isPaid) {
        return {
          ...order,
          status: "paid" as const,
          txHash: verification.txHash ?? order.txHash,
          payerWallet: verification.payerWallet ?? order.payerWallet,
          paidAt: verification.paidAt ?? order.paidAt,
        };
      }

      const expiresMs = Date.parse(order.expiresAt);
      const isExpired = Number.isFinite(expiresMs) && nowMs > expiresMs;

      return {
        ...order,
        status: isExpired ? ("expired" as const) : ("pending" as const),
        txHash: undefined,
        payerWallet: undefined,
        paidAt: undefined,
      };
    })
  );

  return reconciled;
}
