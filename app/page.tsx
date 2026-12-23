"use client";

import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Bot,
  Briefcase,
  CheckCircle2,
  Code2,
  CreditCard,
  Download,
  FileText,
  Layers,
  Link2,
  Mail,
  PlusCircle,
  ShieldCheck,
  Ticket,
  Webhook,
  Zap,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { useDocumentTitle, useLanguage } from "@/lib/i18n";
import { formatUsdc } from "@/lib/orders";

const STEP_ICONS = [PlusCircle, Link2, Zap, BellRing];
const USE_CASE_ICONS = [Code2, Briefcase, Bot, Ticket];

export default function LandingPage() {
  const { locale, t } = useLanguage();
  useDocumentTitle(t.meta.landingTitle);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-surface text-slate-100">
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
              <div className="min-w-0 space-y-7 lg:col-span-7">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.08] px-3.5 py-1.5 font-mono text-[11px] text-brand">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span>{t.landing.heroBadgeNonCustodial}</span>
                  <span className="text-brand/40">•</span>
                  <span>{t.landing.heroBadgeSplit}</span>
                  <span className="text-brand/40">•</span>
                  <span>Soneium Minato Testnet (1946)</span>
                </div>

                <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                  {t.landing.heroTitlePrefix}{" "}
                  <span className="bg-gradient-to-r from-brand via-emerald-300 to-usdc bg-clip-text text-transparent">
                    mUSDC
                  </span>
                  .
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                  {t.landing.heroSubtitleStart}{" "}
                  <span className="font-medium text-slate-200">
                    {t.landing.heroSubtitleHighlight}
                  </span>{" "}
                  {t.landing.heroSubtitleEnd}
                </p>

                <p className="max-w-xl rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3.5 py-2 font-mono text-[11px] text-amber-200/90">
                  {t.landing.mainnetTokenNote}
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_32px_rgba(0,229,160,0.28)] transition hover:bg-brand-dark"
                  >
                    {t.landing.ctaCreateOrder}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#como-funciona"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-slate-100 transition hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    {t.landing.ctaHowItWorks}
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-white/[0.07] pt-6 sm:max-w-lg">
                  <div>
                    <p className="font-mono text-lg font-semibold text-white">
                      99% / 1%
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {t.landing.statSplitDesc}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-white">
                      {t.landing.statCustodyValue}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {t.landing.statCustodyDesc}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-white">
                      {t.landing.statSpeedValue}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {t.landing.statSpeedDesc}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right visual card: Illustrative example */}
              <div className="min-w-0 lg:col-span-5">
                <div className="relative rounded-2xl border border-white/10 bg-surface-card/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        {t.landing.previewLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                        {t.landing.previewOrderId}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 font-mono text-[10px] text-slate-300">
                      <CheckCircle2 className="h-3 w-3 text-brand" />
                      {t.landing.previewVisualBadge}
                    </span>
                  </div>

                  <div className="mt-5 rounded-xl border border-white/[0.07] bg-surface-elevated/90 p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-slate-400">
                        {t.landing.previewAmountLabel}
                      </span>
                      <span className="font-mono text-[11px] text-usdc">
                        Soneium Minato (1946)
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-semibold tracking-tight text-white">
                        {formatUsdc(250, locale)}
                      </span>
                      <span className="font-mono text-sm font-medium text-usdc">
                        mUSDC (Testnet)
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {t.landing.previewConcept}
                    </p>
                  </div>

                  {/* 99% / 1% Split preview */}
                  <div className="mt-4 space-y-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 font-mono text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">
                        {t.landing.previewMerchantLabel}{" "}
                        <span className="text-brand">(99%)</span>
                      </span>
                      <span className="font-medium text-white">
                        {formatUsdc(247.5, locale)} mUSDC
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">
                        {t.landing.previewFeeLabel}
                      </span>
                      <span className="text-slate-300">
                        {formatUsdc(2.5, locale)} mUSDC
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-[99%] rounded-full bg-gradient-to-r from-brand to-usdc" />
                    </div>
                  </div>

                  {/* On-chain router note */}
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-brand/20 bg-brand/[0.06] px-3.5 py-2.5 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-2 text-brand">
                      <Webhook className="h-3.5 w-3.5" />
                      {t.landing.previewRouterNote}
                    </span>
                    <Link
                      href="/dashboard"
                      className="text-slate-200 underline decoration-white/25 underline-offset-4 transition hover:text-brand"
                    >
                      {t.landing.previewCreateReal}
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
                  {t.landing.howEyebrow}
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {t.landing.howTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                  {t.landing.howSubtitle}
                </p>
              </div>

              <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {t.landing.steps.map((step, idx) => {
                  const Icon = STEP_ICONS[idx] ?? PlusCircle;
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
                    {t.landing.useCasesEyebrow}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    {t.landing.useCasesTitle}
                  </h2>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand transition hover:text-brand-dark"
                >
                  {t.landing.useCasesCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-10 grid gap-5 md:grid-cols-2">
                {t.landing.useCases.map((item, idx) => {
                  const Icon = USE_CASE_ICONS[idx] ?? Code2;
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
                <div className="min-w-0 space-y-4 lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                    <Layers className="h-3.5 w-3.5 text-brand" />
                    {t.landing.readyBadge}
                  </div>
                  <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    {t.landing.readyTitle}
                  </h2>
                  <p className="max-w-xl text-sm leading-relaxed text-slate-400">
                    {t.landing.readyBodyStart}{" "}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-200">
                      mUSDC
                    </code>{" "}
                    {t.landing.readyBodyMid1}{" "}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-200">
                      payOrder
                    </code>{" "}
                    {t.landing.readyBodyMid2}{" "}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-200">
                      PayMakerRouter.sol
                    </code>{" "}
                    {t.landing.readyBodyEnd}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-brand-dark"
                    >
                      <CreditCard className="h-4 w-4" />
                      {t.landing.readyCta}
                    </Link>

                    <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
                        <FileText className="h-3.5 w-3.5 text-usdc" />
                        {t.landing.whitepaperBadge}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <a
                          href="/docs/paymaker-whitepaper-v2-es.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition ${
                            locale === "es"
                              ? "border-usdc/50 bg-usdc/15 text-usdc"
                              : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          {t.landing.whitepaperEsLabel}
                        </a>
                        <a
                          href="/docs/paymaker-whitepaper-v2-es.pdf"
                          download="paymaker-whitepaper-v2-es.pdf"
                          title={`${t.landing.whitepaperDownloadAria} (ES)`}
                          aria-label={`${t.landing.whitepaperDownloadAria} (ES)`}
                          className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-400 transition hover:border-usdc/40 hover:text-usdc"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>

                        <a
                          href="/docs/paymaker-whitepaper-v2-en.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition ${
                            locale === "en"
                              ? "border-usdc/50 bg-usdc/15 text-usdc"
                              : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          {t.landing.whitepaperEnLabel}
                        </a>
                        <a
                          href="/docs/paymaker-whitepaper-v2-en.pdf"
                          download="paymaker-whitepaper-v2-en.pdf"
                          title={`${t.landing.whitepaperDownloadAria} (EN)`}
                          aria-label={`${t.landing.whitepaperDownloadAria} (EN)`}
                          className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-400 transition hover:border-usdc/40 hover:text-usdc"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    <a
                      href="mailto:paymaker@cortantescreativos.com.ar"
                      className="inline-flex flex-wrap items-center gap-2 text-xs text-slate-400 transition hover:text-brand"
                    >
                      <Mail className="h-3.5 w-3.5 text-brand" />
                      <span>{t.landing.contactLabel}</span>
                      <span className="font-mono text-slate-200 underline decoration-white/20 underline-offset-4 hover:text-brand">
                        paymaker@cortantescreativos.com.ar
                      </span>
                    </a>
                  </div>
                </div>

                <div className="min-w-0 lg:col-span-5">
                  <div className="rounded-2xl border border-white/10 bg-[#070A11] p-4 font-mono text-xs text-slate-300">
                    <div className="mb-3 flex items-center justify-between border-b border-white/[0.07] pb-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                        {t.landing.jsonHeaderTitle}
                      </span>
                      <span className="text-slate-400">
                        {t.landing.jsonHeaderRight}
                      </span>
                    </div>
                    <pre className="overflow-x-auto leading-relaxed text-slate-300">
{`{
  "event": "order.paid",
  "order_id": "ord_1001",
  "token": "mUSDC",
  "token_address": "0x...",
  "chain_id": 1946,
  "is_testnet": true,
  "amount": 250,
  "amount_usdc": 250,
  "merchant_amount": 247.5,
  "fee_amount": 2.5,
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
