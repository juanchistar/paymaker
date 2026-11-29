"use client";

import { AlertTriangle, LogOut, RefreshCw, Wallet } from "lucide-react";
import { useWallet } from "@/components/WalletProvider";
import { formatUsdc, truncateAddress } from "@/lib/orders";

export function WalletButton() {
  const {
    address,
    isConnected,
    isCorrectNetwork,
    musdcBalance,
    musdcAddress,
    isConnecting,
    isSwitchingNetwork,
    isRefreshingBalance,
    connect,
    disconnect,
    switchToMinato,
    refreshBalance,
  } = useWallet();

  if (!isConnected) {
    return (
      <button
        type="button"
        onClick={connect}
        disabled={isConnecting}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-usdc/35 bg-usdc/10 px-3 py-2 text-xs font-medium text-usdc transition hover:bg-usdc/20 disabled:opacity-60"
      >
        <Wallet className="h-3.5 w-3.5" />
        {isConnecting ? "Conectando..." : "Conectar wallet"}
      </button>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={switchToMinato}
          disabled={isSwitchingNetwork}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/15 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-60"
          title="Tu wallet está en otra red. Hacé clic para cambiar a Soneium Minato (1946)."
        >
          <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
          <span className="hidden sm:inline">
            {isSwitchingNetwork ? "Cambiando..." : "Cambiar a Minato"}
          </span>
          <span className="sm:hidden">Minato</span>
        </button>
        <button
          type="button"
          onClick={disconnect}
          title="Desconectar wallet"
          aria-label="Desconectar wallet"
          className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-slate-400 transition hover:border-white/20 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const parsedBalance = musdcBalance ? parseFloat(musdcBalance) : null;

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {musdcAddress && (
        <button
          type="button"
          onClick={refreshBalance}
          title="Actualizar saldo de mUSDC"
          className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition hover:border-usdc/40 lg:inline-flex"
        >
          <span className="text-usdc">
            {parsedBalance !== null ? `${formatUsdc(parsedBalance)} mUSDC` : "— mUSDC"}
          </span>
          <RefreshCw
            className={`h-3 w-3 text-slate-400 ${
              isRefreshingBalance ? "animate-spin" : ""
            }`}
          />
        </button>
      )}

      <div className="inline-flex items-center gap-2 rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1.5 font-mono text-xs text-brand">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" />
        <span>{truncateAddress(address ?? "", 6, 4)}</span>
        <button
          type="button"
          onClick={disconnect}
          title="Desconectar wallet"
          aria-label="Desconectar wallet"
          className="text-brand/75 transition hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
