import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Bot,
  Briefcase,
  CheckCircle2,
  Code2,
  CreditCard,
  Layers,
  Link2,
  PlusCircle,
  ShieldCheck,
  Ticket,
  Webhook,
  Zap,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

const STEPS = [
  {
    number: "01",
    title: "Creás la orden",
    description:
      "Definís el monto en USDC, el concepto, tu wallet receptora, expiración y un webhook opcional desde el dashboard o API.",
    icon: PlusCircle,
  },
  {
    number: "02",
    title: "Compartís el link",
    description:
      "PayMaker genera un enlace limpio tipo pay.blockmaker.xyz/ord_1042 listo para enviar por chat, mail o embeber en tu app.",
    icon: Link2,
  },
  {
    number: "03",
    title: "Pago en Soneium",
    description:
      "Tu cliente paga en USDC directo contra PayMakerRouter: 99% llega al instante a tu wallet y 1% liquida la comisión sin custodia.",
    icon: Zap,
  },
  {
    number: "04",
    title: "Recibo y webhook",
    description:
      "Se emite un comprobante digital verificable con hash on-chain y disparamos un webhook firmado hacia tu backend en tiempo real.",
    icon: BellRing,
  },
];

const USE_CASES = [
  {
    title: "SaaS & Suscripciones",
    description:
      "Cobrá planes mensuales o créditos de API en USDC y activá cuentas automáticamente al recibir el webhook de pago confirmado.",
    tag: "Webhooks en tiempo real",
    icon: Code2,
  },
  {
    title: "Agencias & Freelancers",
    description:
      "Emití órdenes de cobro profesionales con concepto y vencimiento, sin intermediarios ni retenciones bancarias.",
    tag: "99% directo a tu wallet",
    icon: Briefcase,
  },
  {
    title: "E-commerce & Bots",
    description:
      "Integrá links de checkout en bots de Telegram, Discord o tiendas digitales con validación determinística por ID de orden.",
    tag: "Checkout embebible",
    icon: Bot,
  },
  {
    title: "Eventos & Comunidades",
    description:
      "Vendé entradas, membresías o workshops en Soneium con comprobante instantáneo para cada asistente.",
    tag: "Recibo verificable",
    icon: Ticket,
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-surface text-slate-100">
      {/* Subtle background grid & top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-tech-grid opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(0,229,160,0.14),transparent_70%)]"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="landing" />

        <main className="flex-1">
          {/* HERO */}
          <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 md:pb-28 md:pt-24">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="space-y-7 lg:col-span-7">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.08] px-3.5 py-1.5 font-mono text-[11px] text-brand">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span>Sin custodia</span>
                  <span className="text-brand/40">•</span>
                  <span>99% comercio / 1% comisión</span>
                  <span className="text-brand/40">•</span>
                  <span>Soneium Minato</span>
                </div>

                <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                  Órdenes de cobro automáticas en{" "}
                  <span className="bg-gradient-to-r from-brand via-emerald-300 to-usdc bg-clip-text text-transparent">
                    USDC
                  </span>
                  .
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                  Creá links de pago verificables en segundos. Tus clientes
                  pagan on-chain sin custodia, el contrato reparte{" "}
                  <span className="font-medium text-slate-200">
                    99% directo a tu wallet
                  </span>{" "}
                  y tu sistema recibe recibo digital y webhook al instante.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_32px_rgba(0,229,160,0.28)] transition hover:bg-brand-dark"
                  >
                    Crear orden en Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#como-funciona"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-slate-100 transition hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    Cómo funciona
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-white/[0.07] pt-6 sm:max-w-lg">
                  <div>
                    <p className="font-mono text-lg font-semibold text-white">
                      99% / 1%
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Split atómico on-chain
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-white">
                      0% custodia
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Fondos directo al comercio
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-white">
                      &lt; 2 seg
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Recibo + webhook real-time
                    </p>
                  </div>
                </div>
              </div>

              {/* Right visual card: Illustrative example (clearly separated from live orders) */}
              <div className="lg:col-span-5">
                <div className="relative rounded-2xl border border-white/10 bg-surface-card/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        Ejemplo ilustrativo · Esquema de orden
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                        ord_ejemplo
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 font-mono text-[10px] text-slate-300">
                      <CheckCircle2 className="h-3 w-3 text-brand" />
                      Ejemplo visual
                    </span>
                  </div>

                  <div className="mt-5 rounded-xl border border-white/[0.07] bg-surface-elevated/90 p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-slate-400">
                        Monto ilustrativo
                      </span>
                      <span className="font-mono text-[11px] text-usdc">
                        Soneium Minato (1946)
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-semibold tracking-tight text-white">
                        250,00
                      </span>
                      <span className="font-mono text-sm font-medium text-usdc">
                        USDC
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      Ejemplo de concepto · No corresponde a una orden activa
                    </p>
                  </div>

                  {/* 99% / 1% Split preview */}
                  <div className="mt-4 space-y-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 font-mono text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">
                        Comercio <span className="text-brand">(99%)</span>
                      </span>
                      <span className="font-medium text-white">
                        247,50 USDC
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">
                        Comisión PayMaker (1%)
                      </span>
                      <span className="text-slate-300">2,50 USDC</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-[99%] rounded-full bg-gradient-to-r from-brand to-usdc" />
                    </div>
                  </div>

                  {/* On-chain router note */}
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-brand/20 bg-brand/[0.06] px-3.5 py-2.5 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-2 text-brand">
                      <Webhook className="h-3.5 w-3.5" />
                      Split atómico vía PayMakerRouter
                    </span>
                    <Link
                      href="/dashboard"
                      className="text-slate-200 underline decoration-white/25 underline-offset-4 transition hover:text-brand"
                    >
                      Crear orden real
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* HOW IT WORKS (4 STEPS) */}
          <section
            id="como-funciona"
            className="border-t border-white/[0.07] bg-surface-elevated/40 py-20"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="max-w-2xl">
                <p className="font-mono text-xs uppercase tracking-widest text-brand">
                  Cómo funciona
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Del link de cobro al recibo confirmado en cuatro pasos.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                  Diseñado para operar sin custodia: el contrato enruta los
                  fondos en una sola transacción y notifica automáticamente a tu
                  infraestructura.
                </p>
              </div>

              <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.number}
                      className="group relative rounded-2xl border border-white/[0.08] bg-surface-card/70 p-6 transition hover:border-brand/35 hover:bg-surface-card"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-brand">
                          {step.number}
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 transition group-hover:border-brand/30 group-hover:text-brand">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="mt-5 text-base font-semibold text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-400">
                        {step.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* USE CASES */}
          <section
            id="casos-de-uso"
            className="border-t border-white/[0.07] py-20"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div className="max-w-2xl">
                  <p className="font-mono text-xs uppercase tracking-widest text-usdc">
                    Casos de uso
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Infraestructura de cobros USDC para equipos digitales.
                  </h2>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand transition hover:text-brand-dark"
                >
                  Generar una orden ahora
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-10 grid gap-5 md:grid-cols-2">
                {USE_CASES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-white/[0.08] bg-surface-card/60 p-6 transition hover:border-white/15"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-usdc/25 bg-usdc/10 text-usdc">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-slate-400">
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="mt-5 text-base font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* TECHNICAL READINESS / CTA BANNER */}
          <section className="border-t border-white/[0.07] bg-surface-elevated/40 py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="grid items-center gap-8 rounded-3xl border border-white/10 bg-gradient-to-br from-surface-card via-surface-elevated to-surface-card p-8 lg:grid-cols-12 lg:p-10">
                <div className="space-y-4 lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                    <Layers className="h-3.5 w-3.5 text-brand" />
                    Stack PayMaker · BlockMaker Ecosystem
                  </div>
                  <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Probá el flujo on-chain en Soneium Minato Testnet.
                  </h2>
                  <p className="max-w-xl text-sm leading-relaxed text-slate-400">
                    Generá órdenes desde el dashboard, aprobá{" "}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-200">
                      mUSDC
                    </code>{" "}
                    y ejecutá{" "}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-200">
                      payOrder
                    </code>{" "}
                    en{" "}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-200">
                      PayMakerRouter.sol
                    </code>{" "}
                    con reparto atómico 99% / 1% verificable en Blockscout.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-brand-dark"
                    >
                      <CreditCard className="h-4 w-4" />
                      Abrir Dashboard
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-white/10 bg-[#070A11] p-4 font-mono text-xs text-slate-300">
                    <div className="mb-3 flex items-center justify-between border-b border-white/[0.07] pb-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                        Ejemplo de evento · OrderPaid
                      </span>
                      <span className="text-slate-400">Estructura JSON</span>
                    </div>
                    <pre className="overflow-x-auto leading-relaxed text-slate-300">
{`{
  "event": "OrderPaid",
  "order_id": "ord_1001",
  "network": "soneium-minato (1946)",
  "amount_usdc": "250.00",
  "split": {
    "merchant_99": "247.50",
    "protocol_1": "2.50"
  },
  "tx_hash": "0x..."
}`}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </div>
  );
}
