"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BrowserProvider, Contract, isAddress, parseUnits } from "ethers";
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
import { useDocumentTitle, useLanguage } from "@/lib/i18n";
import { verifyOrderOnChain, verifyTxReceiptOnMinato } from "@/lib/onchain";
import {
  NETWORK_LABEL,
  calculateSplit,
  formatDateTime,
  formatUsdc,
  getOrderExpirationKey,
  isOrderExpired,
  truncateAddress,
} from "@/lib/orders";
import {
  fetchOrderById,
  loadOrders,
  markOrderAsPaidRecord,
  saveOrders,
} from "@/lib/order-store";
import {
  MOCK_USDC_ABI,
  PAYMAKER_ROUTER_ABI,
  SONEIUM_MINATO_EXPLORER_URL,
  USDC_DECIMALS,
  getRouterAddress,
  toOrderIdBytes32,
} from "@/lib/tokens";
import { PayMakerOrder } from "@/lib/types";

type CheckoutErrorKey =
  | "errAlreadyPaid"
  | "errOrderExpired"
  | "errApprove"
  | "errReverted"
  | "errTxVerification"
  | "errInvalidProof"
  | "errDuplicateTx"
  | "errPayOrder";

type TxErrorState = { key: CheckoutErrorKey } | { raw: string } | null;

export default function PublicCheckoutPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? "";
  const wallet = useWallet();
  const { locale, t } = useLanguage();

  const [order, setOrder] = useState<PayMakerOrder | null>(null);
  useDocumentTitle(t.meta.checkoutTitle(order?.id ?? (orderId || undefined)));
  const [hydrated, setHydrated] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isSendingOnChain, setIsSendingOnChain] = useState(false);
  const [allowanceRaw, setAllowanceRaw] = useState<bigint>(BigInt(0));
  const [txError, setTxError] = useState<TxErrorState>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const resolvedTxError = txError
    ? "key" in txError
      ? t.checkout[txError.key]
      : txError.raw
    : null;

  useEffect(() => {
    let active = true;
    const load = async () => {
      const found = await fetchOrderById(orderId);
      if (!active) return;
      setOrder(found);
      setHydrated(true);
    };
    load();
    return () => {
      active = false;
    };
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

  const isExpired = order ? isOrderExpired(order) : false;
  const isSettled = Boolean(order && order.status === "paid");
  const isPaymentLocked =
    !order ||
    isApproving ||
    isSendingOnChain ||
    isSettled ||
    isExpired;

  const effectiveStatus = isSettled
    ? ("paid" as const)
    : isExpired
      ? ("expired" as const)
      : ("pending" as const);

  const refreshAllowance = useCallback(async () => {
    // Solo lectura de allowance en mUSDC cuando MetaMask está conectada en Minato (1946).
    // Nunca ejecuta approve, payOrder ni muta el estado de la orden al montar.
    const injected = wallet.getProvider();
    if (
      !injected ||
      !wallet.address ||
      !wallet.isCorrectNetwork ||
      !wallet.musdcAddress ||
      !routerAddress
    ) {
      setAllowanceRaw(BigInt(0));
      return;
    }

    try {
      const provider = new BrowserProvider(injected);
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
    wallet,
    routerAddress,
  ]);

  useEffect(() => {
    refreshAllowance();
  }, [refreshAllowance]);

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

  async function validateOrderBeforeTx(): Promise<PayMakerOrder | null> {
    if (!order) return null;

    // 1. Reconsultar en Supabase (public.paymaker_orders) antes de firmar/enviar tx
    const latestOrder = (await fetchOrderById(order.id)) ?? order;
    setOrder(latestOrder);

    if (latestOrder.status === "paid") {
      setTxError({ key: "errAlreadyPaid" });
      return null;
    }
    if (isOrderExpired(latestOrder)) {
      setTxError({ key: "errOrderExpired" });
      return null;
    }

    // 2. Verificar en PayMakerRouter on-chain que no haya sido cobrada ya
    const chainCheck = await verifyOrderOnChain(latestOrder.id);
    if (chainCheck.isPaid) {
      if (chainCheck.txHash && chainCheck.payerWallet) {
        const { updatedOrder } = await markOrderAsPaidRecord(latestOrder, {
          txHash: chainCheck.txHash,
          payerWallet: chainCheck.payerWallet,
          paidAt: chainCheck.paidAt,
        });
        setOrder(updatedOrder);
      }
      setTxError({ key: "errAlreadyPaid" });
      return null;
    }

    return latestOrder;
  }

  async function handleApproveMusdc() {
    const injected = wallet.getProvider();
    if (
      isPaymentLocked ||
      !injected ||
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
      const validOrder = await validateOrderBeforeTx();
      if (!validOrder) return;

      const provider = new BrowserProvider(injected);
      const signer = await provider.getSigner();
      const token = new Contract(wallet.musdcAddress, MOCK_USDC_ABI, signer);
      const tx = await token.approve(routerAddress, requiredAmountRaw);
      await tx.wait();
      await refreshAllowance();
    } catch (err) {
      setTxError(
        err instanceof Error ? { raw: err.message } : { key: "errApprove" }
      );
    } finally {
      setIsApproving(false);
    }
  }

  async function handlePayOnChainMusdc() {
    const injected = wallet.getProvider();
    if (
      isPaymentLocked ||
      !order ||
      !injected ||
      !wallet.isConnected ||
      !wallet.address ||
      !isAddress(wallet.address) ||
      !wallet.isCorrectNetwork ||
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
      // Re-validar estado en public.paymaker_orders y on-chain antes de enviar tx
      const validOrder = await validateOrderBeforeTx();
      if (!validOrder) return;

      const provider = new BrowserProvider(injected);
      const signer = await provider.getSigner();
      const signerAddress = await signer.getAddress();
      const router = new Contract(routerAddress, PAYMAKER_ROUTER_ABI, signer);
      const tx = await router.payOrder(
        orderIdBytes32,
        wallet.musdcAddress,
        validOrder.merchantWallet,
        requiredAmountRaw
      );
      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) {
        setTxError({ key: "errReverted" });
        return;
      }
      const confirmedHash = (receipt.hash ?? tx.hash) as string;
      if (!/^0x[0-9a-fA-F]{64}$/.test(confirmedHash)) {
        setTxError({ key: "errInvalidProof" });
        return;
      }

      // Verificar recibo en Soneium Minato RPC (status === 1 y destino PayMakerRouter)
      const rpcCheck = await verifyTxReceiptOnMinato(
        confirmedHash,
        routerAddress
      );
      if (!rpcCheck.valid) {
        setTxError({ key: "errTxVerification" });
        return;
      }

      // Actualizar a 'paid' solo si el estado previo sigue siendo 'pending' y txHash no está usado
      const result = await markOrderAsPaidRecord(validOrder, {
        txHash: confirmedHash,
        payerWallet: signerAddress,
      });

      if (result.conflictReason === "INVALID_PAYMENT_PROOF") {
        setTxError({ key: "errInvalidProof" });
        return;
      }
      if (result.conflictReason === "TX_ALREADY_USED") {
        setTxError({ key: "errDuplicateTx" });
        return;
      }
      if (result.conflictReason === "ORDER_NOT_PENDING") {
        setOrder(result.updatedOrder);
        setTxError({ key: "errAlreadyPaid" });
        return;
      }

      setOrder(
        result.updatedOrder.webhookUrl
          ? { ...result.updatedOrder, webhookStatus: "pending" }
          : result.updatedOrder
      );
      if (result.updatedOrder.webhookUrl) {
        const orderIdToNotify = result.updatedOrder.id;
        void fetch("/api/webhooks/dispatch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: orderIdToNotify,
            txHash: confirmedHash,
          }),
        })
          .then(async (res) => {
            const payload = (await res.json().catch(() => null)) as {
              ok?: boolean;
              status?: number;
            } | null;
            const nextStatus = payload?.ok ? "delivered" : "failed";
            const httpStatus = payload?.status;
            setOrder((prev) =>
              prev && prev.id === orderIdToNotify
                ? {
                    ...prev,
                    webhookStatus: nextStatus,
                    webhookHttpStatus: httpStatus,
                  }
                : prev
            );
            const cached = loadOrders();
            saveOrders(
              cached.map((o) =>
                o.id === orderIdToNotify
                  ? {
                      ...o,
                      webhookStatus: nextStatus,
                      webhookHttpStatus: httpStatus,
                    }
                  : o
              )
            );
          })
          .catch(() => {
            setOrder((prev) =>
              prev && prev.id === orderIdToNotify
                ? { ...prev, webhookStatus: "failed" }
                : prev
            );
          });
      }
      await wallet.refreshBalance();
      await refreshAllowance();
    } catch (err) {
      setTxError(
        err instanceof Error ? { raw: err.message } : { key: "errPayOrder" }
      );
    } finally {
      setIsSendingOnChain(false);
    }
  }

  function buildReceiptText(o: PayMakerOrder): string {
    const s = calculateSplit(o.amountUsdc);
    return [
      t.checkout.receiptTitle,
      `${t.checkout.receiptOrder}: ${o.id}`,
      `${t.checkout.receiptConcept}: ${o.concept}`,
      `${t.checkout.receiptTotal}: ${formatUsdc(o.amountUsdc, locale)} mUSDC`,
      `${t.checkout.receiptMerchant}: ${formatUsdc(s.merchantAmount, locale)} mUSDC -> ${o.merchantWallet}`,
      `${t.checkout.receiptFee}: ${formatUsdc(s.feeAmount, locale)} mUSDC`,
      `${t.checkout.receiptNetwork}: ${t.checkout.networkValue}`,
      t.checkout.testnetNotice,
      `${t.checkout.payerWalletLabel}: ${o.payerWallet ?? t.checkout.notRecorded}`,
      `${t.checkout.receiptTxHash}: ${o.txHash ?? t.checkout.notRecorded}`,
      `${t.checkout.receiptExplorer}: ${o.txHash ? `${SONEIUM_MINATO_EXPLORER_URL}/tx/${o.txHash}` : t.checkout.notRecorded}`,
      `${t.checkout.receiptConfirmed}: ${formatDateTime(o.paidAt, locale)}`,
    ].join("\n");
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-surface text-slate-100">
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
              {t.checkout.backToDashboard}
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-usdc/25 bg-usdc/10 px-3 py-1 font-mono text-[11px] text-usdc">
              <Radio className="h-3 w-3" />
              {NETWORK_LABEL}
            </span>
          </div>

          {!hydrated ? (
            <div className="rounded-3xl border border-white/10 bg-surface-card/90 p-10 text-center font-mono text-xs text-slate-400">
              {t.checkout.loading}
            </div>
          ) : !order ? (
            <div className="rounded-3xl border border-white/10 bg-surface-card/90 p-10 text-center">
              <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                {t.checkout.notFoundEyebrow}
              </p>
              <h1 className="mt-2 text-xl font-semibold text-white">
                {t.checkout.notFoundTitlePrefix}{" "}
                <span className="font-mono text-usdc">{orderId || "—"}</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                {t.checkout.notFoundSubtitle}
              </p>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-brand-dark"
              >
                {t.checkout.goToDashboard}
              </Link>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-surface-card/90 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
              {/* Top Checkout Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-surface-elevated/70 px-6 py-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    {t.checkout.orderHeaderEyebrow}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-white">
                    {order.id}
                  </p>
                </div>
                <StatusBadge
                  status={effectiveStatus}
                  size="md"
                />
              </div>

              <div className="p-6 sm:p-8">
                {/* Amount & Concept */}
                <div className="rounded-2xl border border-white/[0.08] bg-surface-elevated/80 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{t.checkout.amountToPay}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {t.checkout.validityPrefix}{" "}
                      {t.expiration[getOrderExpirationKey(order)]}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="font-mono text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                      {formatUsdc(order.amountUsdc, locale)}
                    </span>
                    <span className="font-mono text-lg font-semibold text-usdc">
                      mUSDC
                    </span>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 font-mono text-[11px] text-amber-200">
                    {t.checkout.testnetNotice}
                  </p>
                  <p className="mt-3 text-sm text-slate-200">{order.concept}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 font-mono text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-slate-500" />
                      {t.checkout.merchantPrefix}{" "}
                      {truncateAddress(order.merchantWallet, 8, 6)}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText("wallet", order.merchantWallet)}
                      className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand"
                    >
                      {copiedField === "wallet" ? (
                        <>
                          <Check className="h-3 w-3 text-brand" />
                          {t.checkout.copiedWallet}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          {t.checkout.copyWallet}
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
                      {t.checkout.splitTitle}
                    </span>
                    <span>99% / 1%</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {t.checkout.merchantWallet99}
                      </span>
                      <span className="font-medium text-brand">
                        {formatUsdc(split.merchantAmount, locale)} mUSDC
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {t.checkout.paymakerFee1}
                      </span>
                      <span className="text-slate-300">
                        {formatUsdc(split.feeAmount, locale)} mUSDC
                      </span>
                    </div>
                  </div>
                </div>

                {/* STATE: PENDING (ON-CHAIN ONLY) */}
                {effectiveStatus === "pending" && (
                  <div className="mt-6">
                    <div className="rounded-2xl border border-usdc/25 bg-usdc/[0.05] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-usdc">
                          <Wallet className="h-3.5 w-3.5" />
                          {t.checkout.onChainPanelTitle}
                        </span>
                        {wallet.isConnected && wallet.isCorrectNetwork && (
                          <span className="font-mono text-[11px] text-slate-300">
                            {t.checkout.balancePrefix}{" "}
                            <strong className="text-usdc">
                              {wallet.musdcBalance !== null
                                ? `${formatUsdc(parseFloat(wallet.musdcBalance), locale)} mUSDC`
                                : t.checkout.balanceQuerying}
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
                              ? t.checkout.connectingMetaMask
                              : t.checkout.connectMetaMask}
                          </button>
                          <p className="text-center text-[11px] text-slate-400">
                            {t.checkout.connectHintPrefix}{" "}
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
                              {t.checkout.wrongNetworkWarning(wallet.chainId)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={wallet.switchToMinato}
                            disabled={wallet.isSwitchingNetwork}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                          >
                            {wallet.isSwitchingNetwork
                              ? t.checkout.switchingNetwork
                              : t.checkout.switchToMinato}
                          </button>
                        </div>
                      ) : !wallet.musdcAddress || !routerAddress ? (
                        <p className="mt-4 rounded-lg border border-amber-400/25 bg-surface/80 px-3 py-2.5 font-mono text-[11px] text-amber-200">
                          {t.checkout.missingEnvPrefix}{" "}
                          <code className="text-white">.env.local</code>:{" "}
                          <code className="text-usdc">
                            NEXT_PUBLIC_MOCK_USDC_ADDRESS
                          </code>{" "}
                          {t.checkout.missingEnvAnd}{" "}
                          <code className="text-usdc">
                            NEXT_PUBLIC_PAYMAKER_ROUTER_ADDRESS
                          </code>
                          .
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                            <span>
                              {t.checkout.routerPrefix} (
                              {truncateAddress(routerAddress, 6, 4)}):
                            </span>
                            <span
                              className={
                                hasEnoughAllowance
                                  ? "text-brand"
                                  : "text-amber-300"
                              }
                            >
                              {hasEnoughAllowance
                                ? t.checkout.allowanceApproved
                                : t.checkout.allowancePending}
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
                                  {t.checkout.step1Approving}
                                </>
                              ) : hasEnoughAllowance ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  {t.checkout.step1Approved}
                                </>
                              ) : (
                                t.checkout.step1Approve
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
                                  {t.checkout.step2Executing}
                                </>
                              ) : (
                                t.checkout.step2Pay(
                                  formatUsdc(order.amountUsdc, locale)
                                )
                              )}
                            </button>
                          </div>

                          {wallet.musdcBalanceRaw < requiredAmountRaw && (
                            <p className="text-[11px] text-amber-300">
                              {t.checkout.insufficientBalance(
                                formatUsdc(order.amountUsdc, locale)
                              )}
                            </p>
                          )}
                        </div>
                      )}

                      {(resolvedTxError || wallet.error) && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
                          <span>{resolvedTxError ?? wallet.error}</span>
                          {!resolvedTxError && wallet.isNoProviderError && (
                            <button
                              type="button"
                              disabled={wallet.isDetecting || wallet.isConnecting}
                              onClick={async () => {
                                const found = await wallet.retryDetection();
                                if (found) {
                                  await wallet.connect();
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-usdc/35 bg-usdc/15 px-2.5 py-1 text-[11px] font-medium text-usdc transition hover:bg-usdc/25 disabled:opacity-60"
                            >
                              {wallet.isDetecting
                                ? t.wallet.detecting
                                : t.wallet.retryDetection}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STATE: EXPIRED */}
                {effectiveStatus === "expired" && (
                  <div className="mt-6 space-y-2 rounded-2xl border border-rose-400/25 bg-rose-400/[0.07] p-5 text-center">
                    <p className="text-sm font-medium text-rose-200">
                      {t.checkout.expiredTitle}
                    </p>
                    <p className="text-xs text-slate-400">
                      {t.checkout.expiredSubtitle}
                    </p>
                  </div>
                )}

                {/* STATE: PAID / SETTLED -> ON-CHAIN RECEIPT */}
                {effectiveStatus === "paid" && (
                  <div className="mt-6 space-y-4">
                    <div className="rounded-2xl border border-brand/35 bg-brand/[0.08] p-5">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/20 text-brand">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h2 className="text-base font-semibold text-white">
                            {t.checkout.settledTitle}
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-300">
                            {t.checkout.settledSubtitle}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2.5 rounded-xl border border-white/10 bg-surface/80 p-4 font-mono text-xs">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-slate-500">
                            {t.checkout.txHashLabel}
                          </span>
                          {order.txHash ? (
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
                                aria-label={t.checkout.copyHashAria}
                              >
                                {copiedField === "txHash" ? (
                                  <Check className="h-3.5 w-3.5 text-brand" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-500">
                              {t.checkout.notRecorded}
                            </span>
                          )}
                        </div>

                        {order.paidAt && (
                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">
                              {t.checkout.confirmationLabel}
                            </span>
                            <span className="text-slate-200">
                              {formatDateTime(order.paidAt, locale)}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500">
                            {t.checkout.networkLabel}
                          </span>
                          <span className="text-usdc">
                            {t.checkout.networkValue}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-500">
                            {t.checkout.payerWalletLabel}
                          </span>
                          {order.payerWallet ? (
                            <div className="flex items-center gap-2 text-right">
                              <a
                                href={`${SONEIUM_MINATO_EXPLORER_URL}/address/${order.payerWallet}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-slate-200 underline decoration-white/20 underline-offset-4 transition hover:text-usdc"
                              >
                                {truncateAddress(order.payerWallet, 8, 6)}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    "payerWallet",
                                    order.payerWallet ?? ""
                                  )
                                }
                                className="text-slate-400 transition hover:text-brand"
                                aria-label={t.checkout.copyPayerAria}
                              >
                                {copiedField === "payerWallet" ? (
                                  <Check className="h-3.5 w-3.5 text-brand" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-500">
                              {t.checkout.notRecorded}
                            </span>
                          )}
                        </div>

                        {order.webhookUrl && (
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                            <span className="inline-flex items-center gap-1.5 text-slate-400">
                              <Webhook className="h-3.5 w-3.5 text-slate-400" />
                              {t.checkout.webhookTargetLabel}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                title={order.webhookUrl}
                                className="max-w-[160px] truncate text-[10px] text-slate-500"
                              >
                                {order.webhookUrl}
                              </span>
                              {order.webhookStatus === "delivered" && (
                                <span className="rounded bg-brand/15 px-2 py-0.5 text-[10px] text-brand">
                                  {t.checkout.webhookDelivered(
                                    order.webhookHttpStatus
                                  )}
                                </span>
                              )}
                              {order.webhookStatus === "failed" && (
                                <span className="rounded bg-amber-400/15 px-2 py-0.5 text-[10px] text-amber-300">
                                  {t.checkout.webhookFailed}
                                </span>
                              )}
                              {order.webhookStatus === "pending" && (
                                <span className="rounded bg-usdc/15 px-2 py-0.5 text-[10px] text-usdc">
                                  {t.checkout.webhookSending}
                                </span>
                              )}
                            </div>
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
                            {t.checkout.receiptCopied}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            {t.checkout.copyReceipt}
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
                          {t.checkout.viewOnBlockscout}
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
