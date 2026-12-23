"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Globe, LayoutDashboard } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { BrandLogo } from "./BrandLogo";
import { WalletButton } from "./WalletButton";
import { useWallet } from "./WalletProvider";

interface NavbarProps {
  variant?: "landing" | "dashboard" | "checkout";
}

export function Navbar({ variant = "landing" }: NavbarProps) {
  const {
    isConnected,
    isCorrectNetwork,
    chainId,
    switchToMinato,
    isSwitchingNetwork,
  } = useWallet();
  const { locale, setLocale, t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0">
        <div className="flex shrink-0 items-center gap-2.5">
          <BrandLogo className="shrink-0" />
          {variant === "landing" && (
            <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-amber-200 sm:inline-flex lg:hidden 2xl:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Minato Testnet · 1946
            </span>
          )}
        </div>

        {variant === "landing" && (
          <nav className="hidden items-center whitespace-nowrap text-slate-400 lg:flex lg:gap-3.5 lg:text-xs xl:gap-5 xl:text-[13px]">
            <a
              href="#como-funciona"
              className="whitespace-nowrap transition-colors hover:text-white"
            >
              {t.nav.howItWorks}
            </a>
            <a
              href="#casos-de-uso"
              className="whitespace-nowrap transition-colors hover:text-white"
            >
              {t.nav.useCases}
            </a>
            <a
              href="https://blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap text-slate-300 transition-colors hover:text-brand"
            >
              blockmaker.xyz
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
            <a
              href="https://app.blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap text-slate-300 transition-colors hover:text-brand"
            >
              BlockMaker dApp
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
            <a
              href="https://play.blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap text-slate-300 transition-colors hover:text-brand"
            >
              AniMaker
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
          </nav>
        )}

        {(variant === "dashboard" || variant === "checkout") && (
          <div className="flex">
            {isConnected && !isCorrectNetwork ? (
              <button
                type="button"
                onClick={switchToMinato}
                disabled={isSwitchingNetwork}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-1 font-mono text-[10px] text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-60 sm:gap-2 sm:px-3 sm:text-[11px]"
              >
                <AlertTriangle className="h-3 w-3 text-amber-300" />
                {isSwitchingNetwork
                  ? t.nav.switchingNetwork
                  : t.nav.wrongNetworkBanner(chainId)}
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/[0.08] px-2.5 py-1 font-mono text-[10px] text-brand sm:gap-2 sm:px-3 sm:text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                <span className="sm:hidden">Minato Testnet · 1946</span>
                <span className="hidden sm:inline">{t.nav.networkBadge}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-nowrap sm:gap-2">
          {/* Language switcher ES / EN */}
          <div
            role="group"
            aria-label="Language selector"
            className="inline-flex shrink-0 items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5 font-mono text-[10px] sm:text-[11px]"
          >
            <Globe className="mx-1.5 hidden h-3 w-3 text-slate-500 sm:block" />
            <button
              type="button"
              onClick={() => setLocale("es")}
              aria-pressed={locale === "es"}
              className={`rounded-md px-1.5 py-0.5 transition sm:px-2 sm:py-1 ${
                locale === "es"
                  ? "bg-brand/20 font-semibold text-brand"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`rounded-md px-1.5 py-0.5 transition sm:px-2 sm:py-1 ${
                locale === "en"
                  ? "bg-brand/20 font-semibold text-brand"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>

          <WalletButton />

          {variant === "landing" ? (
            <Link
              href="/dashboard"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,229,160,0.22)] transition hover:bg-brand-dark sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.nav.goToDashboard}</span>
              <span className="sm:hidden">{t.nav.dashboardShort}</span>
            </Link>
          ) : variant === "dashboard" ? (
            <Link
              href="/"
              className="hidden shrink-0 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white sm:inline-flex"
            >
              {t.nav.landing}
            </Link>
          ) : (
            <Link
              href="/dashboard"
              className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.06] sm:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-brand" />
              {t.nav.panel}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
