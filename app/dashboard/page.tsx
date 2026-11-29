"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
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
import { syncOrdersWithChain } from "@/lib/onchain";
import {
  EXPIRATION_OPTIONS,
  calculateSplit,
  formatDateTime,
  formatUsdc,
  truncateAddress,
} from "@/lib/orders";
import { createOrder, loadOrders, saveOrders } from "@/lib/order-store";
import {
  SONEIUM_MINATO_EXPLORER_URL,
  getRouterAddress,
} from "@/lib/tokens";
import { ExpirationOption, OrderStatus, PayMakerOrder } from "@/lib/types";

type FilterStatus = "all" | OrderStatus;

export default function DashboardPage() {
  const wallet = useWallet();
  const [orders, setOrders] = useState<PayMakerOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [isSyncingChain, setIsSyncingChain] = useState(false);
  const routerAddress = useMemo(() => getRouterAddress(), []);

  // Form state
  const [amountInput, setAmountInput] = useState("25");
  const [concept, setConcept] = useState("");
  const [merchantWallet, setMerchantWallet] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [expiration, setExpiration] = useState<ExpirationOption>("24h");
  const [formError, setFormError] = useState<string | null>(null);

  // UI feedback state
  const [lastCreated, setLastCreated] = useState<PayMakerOrder | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [receiptOrder, setReceiptOrder] = useState<PayMakerOrder | null>(null);

  const syncWithSoneiumMinato = useCallback(async (sourceOrders?: PayMakerOrder[]) => {
    const current = sourceOrders ?? loadOrders();
    if (current.length === 0) {
      setOrders([]);
      return;
    }
    setIsSyncingChain(true);
    try {
      const reconciled = await syncOrdersWithChain(current);
      saveOrders(reconciled);
      setOrders(reconciled);
    } finally {
      setIsSyncingChain(false);
    }
  }, []);

  useEffect(() => {
    const local = loadOrders();
    setOrders(local);
    setHydrated(true);
    syncWithSoneiumMinato(local);
  }, [syncWithSoneiumMinato]);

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
      // Fallback silencioso si el navegador restringe clipboard
    }
    setCopiedId(orderId);
    setTimeout(() => {
      setCopiedId((prev) => (prev === orderId ? null : prev));
    }, 1800);
  }

  function handleCreateOrder(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (parsedAmount <= 0) {
      setFormError("Ingresá un monto válido mayor a 0 USDC.");
      return;
    }
    if (!concept.trim()) {
      setFormError("Ingresá un concepto o referencia para la orden.");
      return;
    }
    if (!isAddress(merchantWallet.trim())) {
      setFormError(
        "Ingresá una wallet receptora EVM válida (0x...) para cobrar on-chain."
      );
      return;
    }

    const { order, nextOrders } = createOrder(orders, {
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
  }

  return (
    <div className="relative min-h-screen bg-surface text-slate-100">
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
                Panel de comercio · Soneium Minato Testnet
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Órdenes de cobro en mUSDC
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Generá links de pago verificables y cobrá on-chain vía
                PayMakerRouter (99% comercio / 1% comisión).
              </p>
            </div>
            <button
              type="button"
              onClick={() => syncWithSoneiumMinato()}
              disabled={isSyncingChain}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-usdc/40 hover:text-white disabled:opacity-60 sm:self-auto"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-usdc ${
                  isSyncingChain ? "animate-spin" : ""
                }`}
              />
              {isSyncingChain ? "Verificando RPC..." : "Sincronizar on-chain"}
            </button>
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
                      Conectada · {truncateAddress(wallet.address ?? "", 6, 4)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                      Red incorrecta (Chain ID {wallet.chainId ?? "?"})
                    </span>
                  )
                ) : (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    Wallet desconectada
                  </span>
                )}
              </div>

              <p className="font-mono text-xs text-slate-400">
                {wallet.isConnected && wallet.isCorrectNetwork ? (
                  wallet.musdcAddress ? (
                    <>
                      Saldo mUSDC:{" "}
                      <strong className="text-usdc">
                        {wallet.musdcBalance !== null
                          ? `${formatUsdc(parseFloat(wallet.musdcBalance))} mUSDC`
                          : "Consultando..."}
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
                          {" · Router: "}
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
                    "Configurá NEXT_PUBLIC_MOCK_USDC_ADDRESS en .env.local para leer tu saldo mUSDC."
                  )
                ) : (
                  "Conectá MetaMask para ver tu saldo de mUSDC (6 decimales) en Minato."
                )}
              </p>
              {wallet.error && (
                <p className="text-xs text-rose-300">{wallet.error}</p>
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
                  {wallet.isConnecting ? "Conectando..." : "Conectar MetaMask"}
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
                      ? "Cambiando red..."
                      : "Cambiar a Soneium Minato"}
                  </button>
                  <button
                    type="button"
                    onClick={wallet.disconnect}
                    className="rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:text-white"
                  >
                    Desconectar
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
                      {isMinting ? "Acuñando..." : "Acuñar 1,000 mUSDC"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={wallet.disconnect}
                    className="rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white"
                  >
                    Desconectar
                  </button>
                </>
              )}
            </div>
          </div>

          {/* KPI Strip */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">Volumen cobrado</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-white">
                {formatUsdc(metrics.totalCollected)}{" "}
                <span className="text-xs font-normal text-usdc">USDC</span>
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">Órdenes pagadas</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-brand">
                {metrics.paidCount}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">Pendientes</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-amber-300">
                {metrics.pendingCount}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 p-4">
              <p className="text-xs text-slate-400">Comisión protocolo (1%)</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-slate-200">
                {formatUsdc(metrics.totalFees)}{" "}
                <span className="text-xs font-normal text-slate-400">USDC</span>
              </p>
            </div>
          </div>

          {/* Main Grid: Form + Orders List */}
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
            {/* Create Order Form */}
            <section className="rounded-2xl border border-white/10 bg-surface-card/90 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Nueva orden de cobro
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Red: Soneium Minato Testnet · Chain ID 1946
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand">
                  <Plus className="h-4 w-4" />
                </span>
              </div>

              <form onSubmit={handleCreateOrder} className="mt-5 space-y-4">
                {/* Monto */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="amount"
                      className="text-xs font-medium text-slate-300"
                    >
                      Monto en USDC *
                    </label>
                    <div className="flex gap-1.5">
                      {[50, 150, 250, 500].map((preset) => (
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
                      USDC
                    </span>
                  </div>

                  {/* Live split preview */}
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-slate-400">
                    <span>
                      Comercio (99%):{" "}
                      <strong className="text-brand">
                        {formatUsdc(liveSplit.merchantAmount)}
                      </strong>
                    </span>
                    <span>
                      Fee (1%):{" "}
                      <strong className="text-slate-200">
                        {formatUsdc(liveSplit.feeAmount)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Concepto */}
                <div>
                  <label
                    htmlFor="concept"
                    className="text-xs font-medium text-slate-300"
                  >
                    Concepto / referencia *
                  </label>
                  <input
                    id="concept"
                    type="text"
                    required
                    value={concept}
                    onChange={(e) => setConcept(e.target.value)}
                    placeholder="Ej. Servicio de diseño Web3 · Factura #104"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                  />
                </div>

                {/* Wallet receptora */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="wallet"
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
                    >
                      <Wallet className="h-3.5 w-3.5 text-slate-400" />
                      Wallet receptora
                    </label>
                    {wallet.address && (
                      <button
                        type="button"
                        onClick={() => setMerchantWallet(wallet.address ?? "")}
                        className="font-mono text-[10px] text-usdc transition hover:underline"
                      >
                        Usar mi wallet
                      </button>
                    )}
                  </div>
                  <input
                    id="wallet"
                    type="text"
                    value={merchantWallet}
                    onChange={(e) => setMerchantWallet(e.target.value)}
                    placeholder="0x71C94E8b2A04fC3e891B34a2D5E10C8B6a119A21"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                  />
                </div>

                {/* Webhook URL opcional */}
                <div>
                  <label
                    htmlFor="webhook"
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
                  >
                    <Webhook className="h-3.5 w-3.5 text-slate-400" />
                    webhook_url{" "}
                    <span className="font-normal text-slate-500">
                      (opcional)
                    </span>
                  </label>
                  <input
                    id="webhook"
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://api.tu-app.xyz/webhooks/paymaker"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-elevated px-3.5 py-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40"
                  />
                </div>

                {/* Expiración */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Expiración de la orden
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
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,229,160,0.24)] transition hover:bg-brand-dark"
                >
                  <Sparkles className="h-4 w-4" />
                  Generar orden de cobro
                </button>
              </form>

              {/* Created Order Callout */}
              {lastCreated && (
                <div className="mt-5 rounded-xl border border-brand/30 bg-brand/[0.08] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                      <CheckCircle2 className="h-4 w-4" />
                      Orden creada: {lastCreated.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLastCreated(null)}
                      className="text-slate-400 transition hover:text-white"
                      aria-label="Cerrar aviso"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-300">
                    /{lastCreated.id} · {formatUsdc(lastCreated.amountUsdc)}{" "}
                    USDC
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
                          Link copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar link
                        </>
                      )}
                    </button>
                    <Link
                      href={`/${lastCreated.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-brand-dark"
                    >
                      Abrir checkout
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </section>

            {/* Orders Table / Cards */}
            <section className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-white">
                  Órdenes en sesión{" "}
                  <span className="ml-1 font-mono text-xs font-normal text-slate-500">
                    ({filteredOrders.length})
                  </span>
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: "Todas" },
                      { id: "pending", label: "Pendientes" },
                      { id: "paid", label: "Pagadas" },
                      { id: "expired", label: "Expiradas" },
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
                  Cargando órdenes...
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-surface-card/40 p-10 text-center">
                  <p className="text-sm text-slate-300">
                    No hay órdenes con este filtro.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Creá una nueva orden desde el formulario o cambiá el filtro.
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
                                Wallet: {truncateAddress(order.merchantWallet)}
                              </span>
                              <span>Expira: {order.expirationLabel}</span>
                              <span>Creada: {formatDateTime(order.createdAt)}</span>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="font-mono text-lg font-semibold text-white">
                              {formatUsdc(order.amountUsdc)}{" "}
                              <span className="text-xs font-medium text-usdc">
                                USDC
                              </span>
                            </p>
                            <p className="font-mono text-[10px] text-slate-500">
                              Neto 99%:{" "}
                              {formatUsdc(
                                calculateSplit(order.amountUsdc).merchantAmount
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
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copiar link
                                </>
                              )}
                            </button>

                            <Link
                              href={`/${order.id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-usdc/40 hover:text-usdc"
                            >
                              Abrir checkout
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          <div>
                            {order.status === "pending" && (
                              <Link
                                href={`/${order.id}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-brand/35 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-slate-950"
                              >
                                Pagar on-chain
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
                                Ver recibo
                              </button>
                            )}
                            {order.status === "expired" && (
                              <span className="font-mono text-[11px] text-rose-300/80">
                                Link vencido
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
                  Recibo on-chain · Soneium Minato
                </p>
                <h3 className="mt-1 font-mono text-lg font-semibold text-white">
                  {receiptOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:text-white"
                aria-label="Cerrar recibo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-brand/25 bg-brand/[0.07] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Total pagado</span>
                  <span className="font-mono text-xl font-semibold text-white">
                    {formatUsdc(receiptOrder.amountUsdc)}{" "}
                    <span className="text-xs text-usdc">USDC</span>
                  </span>
                </div>
                <p className="mt-1 text-slate-400">{receiptOrder.concept}</p>
              </div>

              <div className="space-y-2 rounded-xl border border-white/[0.08] bg-surface-elevated p-4 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Comercio (99%)</span>
                  <span className="text-brand">
                    {formatUsdc(
                      calculateSplit(receiptOrder.amountUsdc).merchantAmount
                    )}{" "}
                    USDC
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Comisión PayMaker (1%)</span>
                  <span className="text-slate-200">
                    {formatUsdc(
                      calculateSplit(receiptOrder.amountUsdc).feeAmount
                    )}{" "}
                    USDC
                  </span>
                </div>
                <div className="border-t border-white/[0.07] pt-2">
                  <span className="block text-[10px] text-slate-500">
                    Tx Hash (Soneium Minato)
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
                  <span className="text-slate-500">Confirmada</span>
                  <span className="text-slate-300">
                    {formatDateTime(receiptOrder.paidAt)}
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
                Cerrar
              </button>
              <Link
                href={`/${receiptOrder.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-brand-dark"
              >
                Ver página pública
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
