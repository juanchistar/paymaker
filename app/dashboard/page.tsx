"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { isAddress } from "ethers";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Plus,
  RefreshCw,
  Sparkles,
  Wallet,
  Webhook,
  X,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { StatusBadge } from "@/components/StatusBadge";
import { useWallet } from "@/components/WalletProvider";
import { useDocumentTitle, useLanguage } from "@/lib/i18n";
import { syncOrdersWithChain } from "@/lib/onchain";
import {
  EXPIRATION_OPTIONS,
  calculateSplit,
  formatDateTime,
  formatUsdc,
  getOrderExpirationKey,
  isValidHttpsUrl,
  truncateAddress,
} from "@/lib/orders";
import {
  createOrderRecord,
  fetchOrders,
  markOrderAsPaidRecord,
  saveOrders,
} from "@/lib/order-store";
import {
  SONEIUM_MINATO_EXPLORER_URL,
  getRouterAddress,
} from "@/lib/tokens";
import { ExpirationOption, OrderStatus, PayMakerOrder } from "@/lib/types";

type FilterStatus = "all" | OrderStatus;

export default function DashboardPage() {
  const wallet = useWallet();
  const { locale, t } = useLanguage();
  useDocumentTitle(t.meta.dashboardTitle);

  const [orders, setOrders] = useState<PayMakerOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [isSyncingChain, setIsSyncingChain] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const routerAddress = useMemo(() => getRouterAddress(), []);
  const conceptInputRef = useRef<HTMLInputElement | null>(null);

  function focusCreateOrderForm() {
    const panel = document.getElementById("create-order-panel");
    panel?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => {
      conceptInputRef.current?.focus();
    }, 180);
  }

  // Form state
  const [amountInput, setAmountInput] = useState("25");
  const [concept, setConcept] = useState("");
  const [merchantWallet, setMerchantWallet] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [expiration, setExpiration] = useState<ExpirationOption>("24h");
  const [formErrorKey, setFormErrorKey] = useState<
    | "errInvalidAmount"
    | "errMissingConcept"
    | "errInvalidWallet"
    | "errInvalidWebhookUrl"
    | null
  >(null);

  // UI feedback state
  const [lastCreated, setLastCreated] = useState<PayMakerOrder | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [receiptOrder, setReceiptOrder] = useState<PayMakerOrder | null>(null);

  const syncWithSoneiumMinato = useCallback(
    async (sourceOrders?: PayMakerOrder[]) => {
      setIsSyncingChain(true);
      try {
        const current = sourceOrders ?? (await fetchOrders());
        if (current.length === 0) {
          setOrders([]);
          return;
        }
        const reconciled = await syncOrdersWithChain(current);
        saveOrders(reconciled);
        setOrders(reconciled);

        // Persistir en Supabase cualquier orden recién confirmada on-chain
        for (const item of reconciled) {
          const prev = current.find((o) => o.id === item.id);
          if (item.status === "paid" && prev?.status !== "paid" && item.txHash) {
            await markOrderAsPaidRecord(item, {
              txHash: item.txHash,
              payerWallet: item.payerWallet ?? "",
              paidAt: item.paidAt,
            });
          }
        }
      } finally {
        setIsSyncingChain(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const loaded = await fetchOrders();
      if (!active) return;
      setOrders(loaded);
      setHydrated(true);
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (wallet.address && !merchantWallet) {
      setMerchantWallet(wallet.address);
    }
  }, [wallet.address, merchantWallet]);

  const parsedAmount = useMemo(() => {
    const normalized = amountInput.replace(",", ".");
    const num = parseFloat(normalized);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [amountInput]);

  const liveSplit = useMemo(() => calculateSplit(parsedAmount), [parsedAmount]);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.status === "paid");
    const pendingOrders = orders.filter((o) => o.status === "pending");
    const totalCollected = paidOrders.reduce((acc, o) => acc + o.amountUsdc, 0);
    const totalFees = paidOrders.reduce(
      (acc, o) => acc + calculateSplit(o.amountUsdc).feeAmount,
      0
    );
    return {
      totalCollected,
      paidCount: paidOrders.length,
      pendingCount: pendingOrders.length,
      totalFees,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  function getOrderUrl(orderId: string): string {
    if (typeof window === "undefined") return `/${orderId}`;
    return `${window.location.origin}/${orderId}`;
  }

  async function handleCopyLink(orderId: string) {
    const url = getOrderUrl(orderId);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore clipboard errors
    }
    setCopiedId(orderId);
    setTimeout(() => {
      setCopiedId((prev) => (prev === orderId ? null : prev));
    }, 1800);
  }

  async function handleCreateOrder(e: FormEvent) {
    e.preventDefault();
    setFormErrorKey(null);

    if (parsedAmount <= 0) {
      setFormErrorKey("errInvalidAmount");
      return;
    }
    if (!concept.trim()) {
      setFormErrorKey("errMissingConcept");
      return;
    }
    if (!isAddress(merchantWallet.trim())) {
      setFormErrorKey("errInvalidWallet");
      return;
    }
    if (webhookUrl.trim() && !isValidHttpsUrl(webhookUrl)) {
      setFormErrorKey("errInvalidWebhookUrl");
      return;
    }

    setIsCreating(true);
    try {
      const { order, nextOrders } = await createOrderRecord(orders, {
        amountUsdc: Math.round(parsedAmount * 100) / 100,
        concept,
        merchantWallet,
        webhookUrl,
        expiration,
      });

      setOrders(nextOrders);
      setLastCreated(order);
      setConcept("");
      setWebhookUrl("");
      setFilter("all");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-surface text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-tech-grid opacity-50"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="dashboard" />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:py-10">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-brand">
                {t.dashboard.eyebrow}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {t.dashboard.title}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {t.dashboard.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={focusCreateOrderForm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(0,229,160,0.2)] transition hover:bg-brand-dark"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.dashboard.newOrderButton}
              </button>
              <button
                type="button"
                onClick={() => syncWithSoneiumMinato()}
                disabled={isSyncingChain}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-usdc/40 hover:text-white disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-usdc ${
                    isSyncingChain ? "animate-spin" : ""
                  }`}
                />
                {isSyncingChain
                  ? t.dashboard.syncingButton
                  : t.dashboard.syncButton}
              </button>
            </div>
          </div>

          {/* Wallet & mUSDC Status Bar */}
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-surface-card/85 p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-white">
                  <Wallet className="h-3.5 w-3.5 text-usdc" />
                  Soneium Minato (Chain ID 1946)
                </span>
                {wallet.isConnected ? (
                  wallet.isCorrectNetwork ? (
                    <span className="rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 font-mono text-[10px] text-brand">
                      {t.dashboard.walletConnected} ·{" "}
                      {truncateAddress(wallet.address ?? "", 6, 4)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                      {t.dashboard.walletWrongNetwork(wallet.chainId)}
                    </span>
                  )
                ) : (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    {t.dashboard.walletDisconnected}
                  </span>
                )}
              </div>

              <p className="font-mono text-xs text-slate-400">
                {wallet.isConnected && wallet.isCorrectNetwork ? (
                  wallet.musdcAddress ? (
                    <>
                      {t.dashboard.balanceLabel}{" "}
                      <strong className="text-usdc">
                        {wallet.musdcBalance !== null
                          ? `${formatUsdc(parseFloat(wallet.musdcBalance), locale)} mUSDC`
                          : t.dashboard.balanceQuerying}
                      </strong>{" "}
                      <a
                        href={`${SONEIUM_MINATO_EXPLORER_URL}/address/${wallet.musdcAddress}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-500 underline decoration-white/15 underline-offset-2 hover:text-usdc"
                      >
                        ({truncateAddress(wallet.musdcAddress, 6, 4)})
                      </a>
                      {routerAddress && (
                        <>
                          {` · ${t.dashboard.routerLabel} `}
                          <a
                            href={`${SONEIUM_MINATO_EXPLORER_URL}/address/${routerAddress}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 underline decoration-white/15 underline-offset-2 hover:text-brand"
                          >
                            {truncateAddress(routerAddress, 6, 4)}
                          </a>
                        </>
                      )}
                    </>
                  ) : (
                    t.dashboard.envMissingNotice
                  )
                ) : (
                  t.dashboard.connectHint
                )}
              </p>
              {wallet.error && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <p className="text-xs text-rose-300">{wallet.error}</p>
                  {wallet.isNoProviderError && (
                    <button
                      type="button"
                      disabled={wallet.isDetecting || wallet.isConnecting}
                      onClick={async () => {
                        const found = await wallet.retryDetection();
                        if (found) {
                          await wallet.connect();
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-usdc/35 bg-usdc/10 px-2.5 py-1 text-[11px] font-medium text-usdc transition hover:bg-usdc/20 disabled:opacity-60"
                    >
                      {wallet.isDetecting
                        ? t.wallet.detecting
                        : t.wallet.retryDetection}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!wallet.isConnected ? (
                <button
                  type="button"
                  onClick={wallet.connect}
                  disabled={wallet.isConnecting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-usdc px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300 disabled:opacity-60"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  {wallet.isConnecting
                    ? t.dashboard.connecting
                    : t.dashboard.connectMetaMask}
                </button>
              ) : !wallet.isCorrectNetwork ? (
                <>
                  <button
                    type="button"
                    onClick={wallet.switchToMinato}
                    disabled={wallet.isSwitchingNetwork}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                  >
                    {wallet.isSwitchingNetwork
                      ? t.dashboard.switchingNetwork
                      : t.dashboard.switchToMinato}
                  </button>
                  <button
                    type="button"
                    onClick={wallet.disconnect}
                    className="rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:text-white"
                  >
                    {t.dashboard.disconnect}
                  </button>
                </>
              ) : (
                <>
                  {wallet.musdcAddress && (
                    <button
                      type="button"
                      disabled={isMinting}
                      onClick={async () => {
                        setIsMinting(true);
                        await wallet.mintTestMusdc(1000);
                        setIsMinting(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-usdc/35 bg-usdc/10 px-3 py-2 text-xs font-medium text-usdc transition hover:bg-usdc/20 disabled:opacity-60"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isMinting
                        ? t.dashboard.mintingButton
                        : t.dashboard.mintButton}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={wallet.disconnect}
                    className="rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white"
                  >
                    {t.dashboard.disconnect}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* KPI Strip */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">{t.dashboard.kpiVolume}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-white">
                {formatUsdc(metrics.totalCollected, locale)}{" "}
                <span className="text-xs font-normal text-usdc">mUSDC</span>
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">{t.dashboard.kpiPaid}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-brand">
                {metrics.paidCount}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">{t.dashboard.kpiPending}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-amber-300">
                {metrics.pendingCount}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">{t.dashboard.kpiFees}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-slate-200">
                {formatUsdc(metrics.totalFees, locale)}{" "}
                <span className="text-xs font-normal text-slate-400">mUSDC</span>
              </p>
            </div>
          </div>

          {/* Main Grid: Form + Orders List */}
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
            {/* Create Order Form */}
            <section
              id="create-order-panel"
              className="min-w-0 scroll-mt-24 rounded-2xl border border-white/10 bg-surface-card/90 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {t.dashboard.formTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {t.dashboard.formNetwork}
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand">
                  <Plus className="h-4 w-4" />
                </span>
              </div>

              <form onSubmit={handleCreateOrder} className="mt-5 space-y-4">
                {/* Amount */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="amount"
                      className="text-xs font-medium text-slate-300"
                    >
                      {t.dashboard.fieldAmount}
                    </label>
                    <div className="flex gap-1.5">
                      {[10, 25, 100, 250].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmountInput(String(preset))}
                          className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-400 transition hover:border-brand/40 hover:text-brand"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 pr-16 font-mono text-sm text-white placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-usdc">
                      mUSDC
                    </span>
                  </div>

                  {/* Live split preview */}
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-slate-400">
                    <span>
                      {t.dashboard.merchantSplitLabel}{" "}
                      <strong className="text-brand">
                        {formatUsdc(liveSplit.merchantAmount, locale)}
                      </strong>
                    </span>
                    <span>
                      {t.dashboard.feeSplitLabel}{" "}
                      <strong className="text-slate-200">
                        {formatUsdc(liveSplit.feeAmount, locale)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Concept */}
                <div>
                  <label
                    htmlFor="concept"
                    className="text-xs font-medium text-slate-300"
                  >
                    {t.dashboard.fieldConcept}
                  </label>
                  <input
                    ref={conceptInputRef}
                    id="concept"
                    type="text"
                    required
                    value={concept}
                    onChange={(e) => setConcept(e.target.value)}
                    placeholder={t.dashboard.fieldConceptPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                  />
                </div>

                {/* Receiving wallet */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="wallet"
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
                    >
                      <Wallet className="h-3.5 w-3.5 text-slate-400" />
                      {t.dashboard.fieldWallet}
                    </label>
                    {wallet.address && (
                      <button
                        type="button"
                        onClick={() => setMerchantWallet(wallet.address ?? "")}
                        className="font-mono text-[10px] text-usdc transition hover:underline"
                      >
                        {t.dashboard.useMyWallet}
                      </button>
                    )}
                  </div>
                  <input
                    id="wallet"
                    type="text"
                    value={merchantWallet}
                    onChange={(e) => setMerchantWallet(e.target.value)}
                    placeholder="0x..."
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                  />
                </div>

                {/* Optional webhook URL */}
                <div>
                  <label
                    htmlFor="webhook"
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
                  >
                    <Webhook className="h-3.5 w-3.5 text-slate-400" />
                    {t.dashboard.fieldWebhook}{" "}
                    <span className="font-normal text-slate-500">
                      {t.dashboard.optional}
                    </span>
                  </label>
                  <input
                    id="webhook"
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://api.your-app.xyz/webhooks/paymaker"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                  />
                </div>

                {/* Expiration */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {t.dashboard.fieldExpiration}
                  </label>
                  <div className="mt-1.5 grid grid-cols-4 gap-2">
                    {EXPIRATION_OPTIONS.map((opt) => {
                      const active = expiration === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setExpiration(opt.value)}
                          className={`rounded-xl border px-2 py-2 font-mono text-[11px] transition ${
                            active
                              ? "border-brand/60 bg-brand/15 text-brand"
                              : "border-white/10 bg-surface-elevated text-slate-400 hover:border-white/20 hover:text-slate-200"
                          }`}
                        >
                          {t.expiration[opt.value]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formErrorKey && (
                  <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
                    {t.dashboard[formErrorKey]}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,229,160,0.24)] transition hover:bg-brand-dark disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {t.dashboard.submitOrder}
                </button>
              </form>

              {/* Created Order Callout */}
              {lastCreated && (
                <div className="mt-5 rounded-xl border border-brand/30 bg-brand/[0.08] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                      <CheckCircle2 className="h-4 w-4" />
                      {t.dashboard.createdTitle} {lastCreated.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLastCreated(null)}
                      className="text-slate-400 transition hover:text-white"
                      aria-label={t.dashboard.closeNotice}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-300">
                    /{lastCreated.id} ·{" "}
                    {formatUsdc(lastCreated.amountUsdc, locale)} mUSDC
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(lastCreated.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand/35 bg-surface px-3 py-1.5 text-xs font-medium text-brand transition hover:bg-brand/10"
                    >
                      {copiedId === lastCreated.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          {t.dashboard.copiedLink}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {t.dashboard.copyLink}
                        </>
                      )}
                    </button>
                    <Link
                      href={`/${lastCreated.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-brand-dark"
                    >
                      {t.dashboard.openCheckout}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </section>

            {/* Orders List */}
            <section className="min-w-0 space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-white">
                  {t.dashboard.ordersHeading}{" "}
                  <span className="ml-1 font-mono text-xs font-normal text-slate-500">
                    ({filteredOrders.length})
                  </span>
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: t.dashboard.filterAll },
                      { id: "pending", label: t.dashboard.filterPending },
                      { id: "paid", label: t.dashboard.filterPaid },
                      { id: "expired", label: t.dashboard.filterExpired },
                    ] as { id: FilterStatus; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        filter === tab.id
                          ? "border-brand/40 bg-brand/15 text-brand"
                          : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {!hydrated ? (
                <div className="rounded-2xl border border-white/[0.08] bg-surface-card/60 p-8 text-center font-mono text-xs text-slate-500">
                  {t.dashboard.loadingOrders}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-surface-card/40 p-10 text-center">
                  <p className="text-sm text-slate-300">
                    {t.dashboard.emptyTitle}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.dashboard.emptySubtitle}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((order) => {
                    const isCopied = copiedId === order.id;
                    return (
                      <article
                        key={order.id}
                        className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4 transition hover:border-white/15 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/${order.id}`}
                                className="font-mono text-sm font-semibold text-white transition hover:text-brand"
                              >
                                {order.id}
                              </Link>
                              <StatusBadge status={order.status} />
                              {order.webhookUrl && (
                                <span
                                  title={order.webhookUrl}
                                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                                >
                                  <Webhook className="h-2.5 w-2.5 text-usdc" />
                                  webhook
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 truncate text-sm text-slate-200">
                              {order.concept}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-500">
                              <span>
                                {t.dashboard.walletPrefix}{" "}
                                {truncateAddress(order.merchantWallet)}
                              </span>
                              <span>
                                {t.dashboard.expiresPrefix}{" "}
                                {t.expiration[getOrderExpirationKey(order)]}
                              </span>
                              <span>
                                {t.dashboard.createdPrefix}{" "}
                                {formatDateTime(order.createdAt, locale)}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="font-mono text-lg font-semibold text-white">
                              {formatUsdc(order.amountUsdc, locale)}{" "}
                              <span className="text-xs font-medium text-usdc">
                                mUSDC
                              </span>
                            </p>
                            <p className="font-mono text-[10px] text-slate-500">
                              {t.dashboard.net99Prefix}{" "}
                              {formatUsdc(
                                calculateSplit(order.amountUsdc).merchantAmount,
                                locale
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyLink(order.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-brand" />
                                  {t.dashboard.copied}
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  {t.dashboard.copyLink}
                                </>
                              )}
                            </button>

                            <Link
                              href={`/${order.id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-usdc/40 hover:text-usdc"
                            >
                              {t.dashboard.openCheckout}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          <div>
                            {order.status === "pending" && (
                              <Link
                                href={`/${order.id}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-brand/35 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-slate-950"
                              >
                                {t.dashboard.payOnChain}
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            )}
                            {order.status === "paid" && (
                              <button
                                type="button"
                                onClick={() => setReceiptOrder(order)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-usdc/35 bg-usdc/10 px-3 py-1.5 text-xs font-semibold text-usdc transition hover:bg-usdc/20"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                {t.dashboard.viewReceipt}
                              </button>
                            )}
                            {order.status === "expired" && (
                              <span className="font-mono text-[11px] text-rose-300/80">
                                {t.dashboard.expiredLink}
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </main>

        <Footer />
      </div>

      {/* Receipt Preview Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-surface-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-brand">
                  {t.dashboard.modalEyebrow}
                </p>
                <h3 className="mt-1 font-mono text-lg font-semibold text-white">
                  {receiptOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:text-white"
                aria-label={t.dashboard.modalCloseAria}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-brand/25 bg-brand/[0.07] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {t.dashboard.modalTotalPaid}
                  </span>
                  <span className="font-mono text-xl font-semibold text-white">
                    {formatUsdc(receiptOrder.amountUsdc, locale)}{" "}
                    <span className="text-xs text-usdc">mUSDC</span>
                  </span>
                </div>
                <p className="mt-1 text-slate-400">{receiptOrder.concept}</p>
              </div>

              <div className="space-y-2 rounded-xl border border-white/[0.08] bg-surface-elevated p-4 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {t.dashboard.modalMerchant99}
                  </span>
                  <span className="text-brand">
                    {formatUsdc(
                      calculateSplit(receiptOrder.amountUsdc).merchantAmount,
                      locale
                    )}{" "}
                    mUSDC
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {t.dashboard.modalFee1}
                  </span>
                  <span className="text-slate-200">
                    {formatUsdc(
                      calculateSplit(receiptOrder.amountUsdc).feeAmount,
                      locale
                    )}{" "}
                    mUSDC
                  </span>
                </div>
                <div className="border-t border-white/[0.07] pt-2">
                  <span className="block text-[10px] text-slate-500">
                    {t.dashboard.modalTxHashLabel}
                  </span>
                  {receiptOrder.txHash ? (
                    <a
                      href={`${SONEIUM_MINATO_EXPLORER_URL}/tx/${receiptOrder.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 break-all text-[11px] text-usdc underline decoration-usdc/35 underline-offset-4 hover:text-brand"
                    >
                      {receiptOrder.txHash}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-[11px] text-slate-400">
                      —
                    </span>
                  )}
                </div>
                <div className="flex justify-between pt-1 text-[11px]">
                  <span className="text-slate-500">
                    {t.dashboard.modalPayerLabel}
                  </span>
                  <span className="text-slate-300">
                    {receiptOrder.payerWallet
                      ? truncateAddress(receiptOrder.payerWallet, 8, 6)
                      : t.dashboard.modalNotRecorded}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-[11px]">
                  <span className="text-slate-500">
                    {t.dashboard.modalConfirmed}
                  </span>
                  <span className="text-slate-300">
                    {formatDateTime(receiptOrder.paidAt, locale)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 transition hover:text-white"
              >
                {t.dashboard.modalClose}
              </button>
              <Link
                href={`/${receiptOrder.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-brand-dark"
              >
                {t.dashboard.modalPublicPage}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
