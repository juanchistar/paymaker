"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { WalletButton } from "./WalletButton";
import { useWallet } from "./WalletProvider";

interface NavbarProps {
  variant?: "landing" | "dashboard" | "checkout";
}

export function Navbar({ variant = "landing" }: NavbarProps) {
  const { isConnected, isCorrectNetwork, chainId, switchToMinato, isSwitchingNetwork } =
    useWallet();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo className="shrink-0" />

        {variant === "landing" && (
          <nav className="hidden items-center gap-5 text-sm text-slate-400 md:flex lg:gap-7">
            <a
              href="#como-funciona"
              className="transition-colors hover:text-white"
            >
              Cómo funciona
            </a>
            <a
              href="#casos-de-uso"
              className="transition-colors hover:text-white"
            >
              Casos de uso
            </a>
            <a
              href="https://blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-brand"
            >
              blockmaker.xyz
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </nav>
        )}

        {(variant === "dashboard" || variant === "checkout") && (
          <div className="hidden md:flex">
            {isConnected && !isCorrectNetwork ? (
              <button
                type="button"
                onClick={switchToMinato}
                disabled={isSwitchingNetwork}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 font-mono text-[11px] text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-60"
              >
                <AlertTriangle className="h-3 w-3 text-amber-300" />
                {isSwitchingNetwork
                  ? "Cambiando a Soneium Minato..."
                  : `Red incorrecta (Chain ID ${chainId ?? "?"}) · Cambiar a Minato (1946)`}
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.08] px-3 py-1 font-mono text-[11px] text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                Soneium Minato Testnet · Chain ID 1946
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 sm:gap-2.5">
          <WalletButton />
          {variant === "landing" ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,229,160,0.22)] transition hover:bg-brand-dark"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ir al Dashboard</span>
              <span className="sm:hidden">Dashboard</span>
            </Link>
          ) : variant === "dashboard" ? (
            <Link
              href="/"
              className="hidden rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white sm:inline-flex"
            >
              Landing
            </Link>
          ) : (
            <Link
              href="/dashboard"
              className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.06] sm:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-brand" />
              Panel
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
