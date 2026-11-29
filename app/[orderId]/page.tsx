"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BrowserProvider, Contract, parseUnits } from "ethers";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Radio,
  ShieldCheck,
  Wallet,
  Webhook,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { StatusBadge } from "@/components/StatusBadge";
import { useWallet } from "@/components/WalletProvider";
import {
  NETWORK_LABEL,
  calculateSplit,
  formatDateTime,
  formatUsdc,
  truncateAddress,
} from "@/lib/orders";
import {
  findOrderById,
  loadOrders,
  markOrderAsPaid,
} from "@/lib/order-store";
import { verifyOrderOnChain } from "@/lib/onchain";
import {
  MOCK_USDC_ABI,
  PAYMAKER_ROUTER_ABI,
  SONEIUM_MINATO_EXPLORER_URL,
  USDC_DECIMALS,
  getRouterAddress,
  toOrderIdBytes32,
} from "@/lib/tokens";
import { PayMakerOrder } from "@/lib/types";

export default function PublicCheckoutPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? "";
  const wallet = useWallet();

  const [order, setOrder] = useState<PayMakerOrder | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isSendingOnChain, setIsSendingOnChain] = useState(false);
  const [allowanceRaw, setAllowanceRaw] = useState<bigint>(BigInt(0));
  const [alreadyPaidOnChain, setAlreadyPaidOnChain] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    const stored = loadOrders();
    setOrder(findOrderById(stored, orderId));
    setHydrated(true);
  }, [orderId]);

  const split = useMemo(
    () => calculateSplit(order?.amountUsdc ?? 0),
    [order?.amountUsdc]
  );

  const requiredAmountRaw = useMemo(() => {
    if (!order || order.amountUsdc <= 0) return BigInt(0);
    return parseUnits(order.amountUsdc.toFixed(USDC_DECIMALS), USDC_DECIMALS);
  }, [order]);

  const routerAddress = useMemo(() => getRouterAddress(), []);

  const orderIdBytes32 = useMemo(
    () => (order ? toOrderIdBytes32(order.id) : ""),
    [order]
  );

  const hasEnoughAllowance =
    requiredAmountRaw > BigInt(0) && allowanceRaw >= requiredAmountRaw;

  const refreshOnChainState = useCallback(async () => {
    // 1. Verificar estado real de la orden contra Soneium Minato RPC (incluso sin wallet conectada)
    if (order?.id && routerAddress) {
      const verification = await verifyOrderOnChain(order.id);
      setAlreadyPaidOnChain(verification.isPaid);
      if (verification.isPaid && order.status !== "paid") {
        const current = loadOrders();
        const { updatedOrder } = markOrderAsPaid(current, order.id, {
          txHash: verification.txHash ?? order.txHash ?? "",
          payerWallet: verification.payerWallet ?? order.payerWallet ?? "",
        });
        if (updatedOrder) {
          setOrder(updatedOrder);
        }
      }
    } else {
      setAlreadyPaidOnChain(false);
    }

    // 2. Consultar allowance real en mUSDC si MetaMask está conectada en Minato (1946)
    if (
      typeof window === "undefined" ||
      !window.ethereum ||
      !wallet.address ||
      !wallet.isCorrectNetwork ||
      !wallet.musdcAddress ||
      !routerAddress
    ) {
      setAllowanceRaw(BigInt(0));
      return;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);
      const token = new Contract(wallet.musdcAddress, MOCK_USDC_ABI, provider);
      const currentAllowance: bigint = await token.allowance(
        wallet.address,
        routerAddress
      );
      setAllowanceRaw(currentAllowance);
    } catch {
      setAllowanceRaw(BigInt(0));
    }
  }, [
    order?.id,
    order?.status,
    order?.txHash,
    order?.payerWallet,
    wallet.address,
    wallet.isCorrectNetwork,
    wallet.musdcAddress,
    routerAddress,
  ]);

  useEffect(() => {
    refreshOnChainState();
  }, [refreshOnChainState]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
    setCopiedField(key);
    setTimeout(() => {
      setCopiedField((prev) => (prev === key ? null : prev));
    }, 1800);
  }

  async function handleApproveMusdc() {
    if (
      !window.ethereum ||
      !wallet.address ||
      !wallet.musdcAddress ||
      !routerAddress ||
      requiredAmountRaw <= BigInt(0)
    ) {
      return;
    }

    setTxError(null);
    setIsApproving(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const token = new Contract(wallet.musdcAddress, MOCK_USDC_ABI, signer);
      const tx = await token.approve(routerAddress, requiredAmountRaw);
      await tx.wait();
      await refreshOnChainState();
    } catch (err) {
      setTxError(
        err instanceof Error
          ? err.message
          : "No se pudo aprobar el gasto de mUSDC."
      );
    } finally {
      setIsApproving(false);
    }
  }

  async function handlePayOnChainMusdc() {
    if (
      !order ||
      !window.ethereum ||
      !wallet.address ||
      !wallet.musdcAddress ||
      !routerAddress ||
      !orderIdBytes32 ||
      requiredAmountRaw <= BigInt(0)
    ) {
      return;
    }

    setTxError(null);
    setIsSendingOnChain(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const router = new Contract(routerAddress, PAYMAKER_ROUTER_ABI, signer);
      const tx = await router.payOrder(
        orderIdBytes32,
        wallet.musdcAddress,
        order.merchantWallet,
        requiredAmountRaw
      );
      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) {
        throw new Error(
          "La transacción fue revertida on-chain en Soneium Minato."
        );
      }
      const confirmedHash = (receipt.hash ?? tx.hash) as string;

      const current = loadOrders();
      const { updatedOrder } = markOrderAsPaid(current, order.id, {
        txHash: confirmedHash,
        payerWallet: wallet.address,
      });
      if (updatedOrder) {
        setOrder(updatedOrder);
      }
      await wallet.refreshBalance();
      await refreshOnChainState();
    } catch (err) {
      setTxError(
        err instanceof Error
          ? err.message
          : "Error al ejecutar payOrder en PayMakerRouter."
      );
    } finally {
      setIsSendingOnChain(false);
    }
  }

  function buildReceiptText(o: PayMakerOrder): string {
    const s = calculateSplit(o.amountUsdc);
    return [
      `PayMaker — Recibo On-Chain (Soneium Minato)`,
      `Orden: ${o.id}`,
      `Concepto: ${o.concept}`,
      `Total: ${formatUsdc(o.amountUsdc)} mUSDC`,
      `Comercio (99%): ${formatUsdc(s.merchantAmount)} mUSDC -> ${o.merchantWallet}`,
      `Comisión PayMaker (1%): ${formatUsdc(s.feeAmount)} mUSDC`,
      `Red: Soneium Minato Testnet (Chain ID 1946)`,
      `Tx Hash: ${o.txHash ?? "—"}`,
      `Explorer: ${o.txHash ? `${SONEIUM_MINATO_EXPLORER_URL}/tx/${o.txHash}` : "—"}`,
      `Confirmado: ${formatDateTime(o.paidAt)}`,
    ].join("\n");
  }

  return (
    <div className="relative min-h-screen bg-surface text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-tech-grid opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_55%_45%_at_50%_-5%,rgba(56,189,248,0.12),transparent_70%)]"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="checkout" />

        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Dashboard
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-usdc/25 bg-usdc/10 px-3 py-1 font-mono text-[11px] text-usdc">
              <Radio className="h-3 w-3" />
              {NETWORK_LABEL}
            </span>
          </div>

          {!hydrated ? (
            <div className="rounded-3xl border border-white/10 bg-surface-card/90 p-10 text-center font-mono text-xs text-slate-400">
              Cargando orden de pago...
            </div>
          ) : !order ? (
            <div className="rounded-3xl border border-white/10 bg-surface-card/90 p-10 text-center">
              <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                Orden no encontrada
              </p>
              <h1 className="mt-2 text-xl font-semibold text-white">
                No existe ninguna orden activa con el ID{" "}
                <span className="font-mono text-usdc">{orderId || "—"}</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Creá una orden real desde el Dashboard para generar su link de
                cobro on-chain en Soneium Minato.
              </p>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-brand-dark"
              >
                Ir al Dashboard
              </Link>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-surface-card/90 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
              {/* Top Checkout Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-surface-elevated/70 px-6 py-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Orden de cobro PayMaker
                  </p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-white">
                    {order.id}
                  </p>
                </div>
                <StatusBadge
                  status={alreadyPaidOnChain ? "paid" : order.status}
                  size="md"
                />
              </div>

              <div className="p-6 sm:p-8">
                {/* Amount & Concept */}
                <div className="rounded-2xl border border-white/[0.08] bg-surface-elevated/80 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Importe a pagar</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      Vigencia: {order.expirationLabel}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="font-mono text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                      {formatUsdc(order.amountUsdc)}
                    </span>
                    <span className="font-mono text-lg font-semibold text-usdc">
                      mUSDC
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-200">{order.concept}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 font-mono text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-slate-500" />
                      Comercio: {truncateAddress(order.merchantWallet, 8, 6)}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText("wallet", order.merchantWallet)}
                      className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand"
                    >
                      {copiedField === "wallet" ? (
                        <>
                          <Check className="h-3 w-3 text-brand" />
                          Copiada
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copiar wallet
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Split 99% / 1% Breakdown */}
                <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 font-mono text-xs">
                  <div className="mb-2.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                      Reparto atómico sin custodia (PayMakerRouter)
                    </span>
                    <span>99% / 1%</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        Wallet comercio (99%)
                      </span>
                      <span className="font-medium text-brand">
                        {formatUsdc(split.merchantAmount)} mUSDC
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        Comisión PayMaker (1%)
                      </span>
                      <span className="text-slate-300">
                        {formatUsdc(split.feeAmount)} mUSDC
                      </span>
                    </div>
                  </div>
                </div>

                {/* STATE: PENDING (ON-CHAIN ONLY) */}
                {order.status === "pending" && !alreadyPaidOnChain && (
                  <div className="mt-6">
                    <div className="rounded-2xl border border-usdc/25 bg-usdc/[0.05] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-usdc">
                          <Wallet className="h-3.5 w-3.5" />
                          Pago on-chain en mUSDC · Soneium Minato (1946)
                        </span>
                        {wallet.isConnected && wallet.isCorrectNetwork && (
                          <span className="font-mono text-[11px] text-slate-300">
                            Saldo:{" "}
                            <strong className="text-usdc">
                              {wallet.musdcBalance !== null
                                ? `${formatUsdc(parseFloat(wallet.musdcBalance))} mUSDC`
                                : "Consultando..."}
                            </strong>
                          </span>
                        )}
                      </div>

                      {!wallet.isConnected ? (
                        <div className="mt-4 space-y-2.5">
                          <button
                            type="button"
                            onClick={wallet.connect}
                            disabled={wallet.isConnecting}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,229,160,0.24)] transition hover:bg-brand-dark disabled:opacity-60"
                          >
                            <Wallet className="h-4 w-4" />
                            {wallet.isConnecting
                              ? "Conectando MetaMask..."
                              : "Conectar wallet (MetaMask)"}
                          </button>
                          <p className="text-center text-[11px] text-slate-400">
                            Conectá MetaMask en Soneium Minato (Chain ID 1946)
                            para aprobar mUSDC y ejecutar{" "}
                            <code className="font-mono text-slate-300">
                              payOrder
                            </code>
                            .
                          </p>
                        </div>
                      ) : !wallet.isCorrectNetwork ? (
                        <div className="mt-4 space-y-2.5">
                          <div className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                            <span>
                              Red actual (Chain ID {wallet.chainId ?? "?"}) no
                              es Soneium Minato (1946).
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={wallet.switchToMinato}
                            disabled={wallet.isSwitchingNetwork}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                          >
                            {wallet.isSwitchingNetwork
                              ? "Cambiando red..."
                              : "Cambiar a Soneium Minato (1946)"}
                          </button>
                        </div>
                      ) : !wallet.musdcAddress || !routerAddress ? (
                        <p className="mt-4 rounded-lg border border-amber-400/25 bg-surface/80 px-3 py-2.5 font-mono text-[11px] text-amber-200">
                          Faltan variables en{" "}
                          <code className="text-white">.env.local</code>:{" "}
                          <code className="text-usdc">
                            NEXT_PUBLIC_MOCK_USDC_ADDRESS
                          </code>{" "}
                          y{" "}
                          <code className="text-usdc">
                            NEXT_PUBLIC_PAYMAKER_ROUTER_ADDRESS
                          </code>
                          .
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                            <span>
                              Router ({truncateAddress(routerAddress, 6, 4)}):
                            </span>
                            <span
                              className={
                                hasEnoughAllowance
                                  ? "text-brand"
                                  : "text-amber-300"
                              }
                            >
                              {hasEnoughAllowance
                                ? "Allowance aprobado ✓"
                                : "Paso 1 pendiente (approve)"}
                            </span>
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <button
                              type="button"
                              disabled={
                                isApproving ||
                                isSendingOnChain ||
                                hasEnoughAllowance
                              }
                              onClick={handleApproveMusdc}
                              className="inline-flex items-center justify-center gap-2 rounded-xl border border-usdc/40 bg-usdc/15 px-4 py-3 text-xs font-semibold text-usdc transition hover:bg-usdc/25 disabled:cursor-not-allowed disabled:opacity-55"
                            >
                              {isApproving ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Aprobando mUSDC...
                                </>
                              ) : hasEnoughAllowance ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  1. mUSDC aprobado
                                </>
                              ) : (
                                "1. Aprobar mUSDC"
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={
                                isSendingOnChain ||
                                isApproving ||
                                !hasEnoughAllowance ||
                                wallet.musdcBalanceRaw < requiredAmountRaw
                              }
                              onClick={handlePayOnChainMusdc}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,229,160,0.22)] transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isSendingOnChain ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Ejecutando payOrder...
                                </>
                              ) : (
                                `2. Pagar ${formatUsdc(order.amountUsdc)} mUSDC`
                              )}
                            </button>
                          </div>

                          {wallet.musdcBalanceRaw < requiredAmountRaw && (
                            <p className="text-[11px] text-amber-300">
                              Saldo mUSDC insuficiente para cubrir{" "}
                              {formatUsdc(order.amountUsdc)} mUSDC. Podés acuñar
                              mUSDC en Minato desde el Dashboard.
                            </p>
                          )}
                        </div>
                      )}

                      {(txError || wallet.error) && (
                        <p className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
                          {txError ?? wallet.error}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* STATE: EXPIRED */}
                {order.status === "expired" && !alreadyPaidOnChain && (
                  <div className="mt-6 space-y-2 rounded-2xl border border-rose-400/25 bg-rose-400/[0.07] p-5 text-center">
                    <p className="text-sm font-medium text-rose-200">
                      Esta orden de cobro expiró y ya no acepta pagos.
                    </p>
                    <p className="text-xs text-slate-400">
                      Generá una nueva orden desde el Dashboard para cobrar en
                      Soneium Minato.
                    </p>
                  </div>
                )}

                {/* STATE: PAID / LIQUIDADA -> ON-CHAIN RECEIPT */}
                {(order.status === "paid" || alreadyPaidOnChain) && (
                  <div className="mt-6 space-y-4">
                    <div className="rounded-2xl border border-brand/35 bg-brand/[0.08] p-5">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/20 text-brand">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h2 className="text-base font-semibold text-white">
                            Orden liquidada on-chain · Recibo verificable
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-300">
                            Transacción confirmada en PayMakerRouter con reparto
                            atómico 99% comercio / 1% comisión en Soneium
                            Minato.
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2.5 rounded-xl border border-white/10 bg-surface/80 p-4 font-mono text-xs">
                        {order.txHash && (
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-slate-500">Tx Hash</span>
                            <div className="flex items-center gap-2 text-right">
                              <a
                                href={`${SONEIUM_MINATO_EXPLORER_URL}/tx/${order.txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-usdc underline decoration-usdc/35 underline-offset-4 transition hover:text-brand"
                              >
                                {truncateAddress(order.txHash, 12, 10)}
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText("txHash", order.txHash ?? "")
                                }
                                className="text-slate-400 transition hover:text-brand"
                                aria-label="Copiar hash"
                              >
                                {copiedField === "txHash" ? (
                                  <Check className="h-3.5 w-3.5 text-brand" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        {order.paidAt && (
                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">Confirmación</span>
                            <span className="text-slate-200">
                              {formatDateTime(order.paidAt)}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500">Red</span>
                          <span className="text-usdc">
                            Soneium Minato Testnet (1946)
                          </span>
                        </div>

                        {order.payerWallet && (
                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">
                              Wallet pagadora
                            </span>
                            <span className="text-slate-300">
                              {truncateAddress(order.payerWallet, 8, 6)}
                            </span>
                          </div>
                        )}

                        {order.webhookUrl && (
                          <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-2.5">
                            <span className="inline-flex items-center gap-1.5 text-slate-400">
                              <Webhook className="h-3.5 w-3.5 text-slate-400" />
                              Webhook destino
                            </span>
                            <span className="truncate text-[10px] text-slate-400">
                              {order.webhookUrl}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          copyText("receipt", buildReceiptText(order))
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-white transition hover:border-white/25 hover:bg-white/[0.08]"
                      >
                        {copiedField === "receipt" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-brand" />
                            Recibo copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar recibo
                          </>
                        )}
                      </button>

                      {order.txHash && (
                        <a
                          href={`${SONEIUM_MINATO_EXPLORER_URL}/tx/${order.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-usdc/15 px-4 py-2.5 text-xs font-semibold text-usdc transition hover:bg-usdc/25"
                        >
                          Ver en Blockscout
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        <Footer />
      </div>
    </div>
  );
}
