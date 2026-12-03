"use client";

import { AlertTriangle, LogOut, RefreshCw, Wallet, X } from "lucide-react";
import { useWallet } from "@/components/WalletProvider";
import { useLanguage } from "@/lib/i18n";
import { formatUsdc, truncateAddress } from "@/lib/orders";

export function WalletButton() {
  const {
    address,
    isConnected,
    isCorrectNetwork,
    musdcBalance,
    musdcAddress,
    isConnecting,
    isDetecting,
    isSwitchingNetwork,
    isRefreshingBalance,
    error,
    isNoProviderError,
    connect,
    disconnect,
    retryDetection,
    clearError,
    switchToMinato,
    refreshBalance,
  } = useWallet();
  const { locale, t } = useLanguage();

  const handleRetryAndConnect = async () => {
    const found = await retryDetection();
    if (found) {
      await connect();
    }
  };

  if (!isConnected) {
    return (
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={connect}
          disabled={isConnecting || isDetecting}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-usdc/35 bg-usdc/10 px-2 py-1.5 text-[11px] font-medium text-usdc transition hover:bg-usdc/20 disabled:opacity-60 sm:px-3 sm:py-2 sm:text-xs"
        >
          <Wallet className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {isDetecting
              ? t.wallet.detecting
              : isConnecting
                ? t.wallet.connecting
                : t.wallet.connect}
          </span>
          <span className="sm:hidden">
            {isDetecting
              ? t.wallet.detecting
              : isConnecting
                ? t.wallet.connecting
                : t.wallet.connectShort}
          </span>
        </button>

        {isNoProviderError && error && (
          <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-rose-400/30 bg-surface-card p-3 shadow-xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs leading-relaxed text-rose-200">{error}</p>
              <button
                type="button"
                onClick={clearError}
                aria-label="Close"
                className="shrink-0 text-slate-400 transition hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleRetryAndConnect}
              disabled={isDetecting || isConnecting}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-usdc/35 bg-usdc/15 px-2.5 py-1.5 text-[11px] font-medium text-usdc transition hover:bg-usdc/25 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${isDetecting ? "animate-spin" : ""}`}
              />
              {isDetecting ? t.wallet.detecting : t.wallet.retryDetection}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={switchToMinato}
          disabled={isSwitchingNetwork}
          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/15 px-2 py-1.5 text-[11px] font-medium text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-60 sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs"
          title={t.wallet.wrongNetworkTitle}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
          <span className="hidden sm:inline">
            {isSwitchingNetwork ? t.wallet.switching : t.wallet.switchToMinato}
          </span>
          <span className="sm:hidden">{t.wallet.switchShort}</span>
        </button>
        <button
          type="button"
          onClick={disconnect}
          title={t.wallet.disconnect}
          aria-label={t.wallet.disconnect}
          className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-400 transition hover:border-white/20 hover:text-white sm:p-2"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const parsedBalance = musdcBalance ? parseFloat(musdcBalance) : null;

  return (
    <div className="flex min-w-0 shrink-0 items-center gap-1.5">
      {musdcAddress && (
        <button
          type="button"
          onClick={refreshBalance}
          title={t.wallet.refreshBalance}
          className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition hover:border-usdc/40 lg:inline-flex"
        >
          <span className="text-usdc">
            {parsedBalance !== null
              ? `${formatUsdc(parsedBalance, locale)} mUSDC`
              : "— mUSDC"}
          </span>
          <RefreshCw
            className={`h-3 w-3 text-slate-400 ${
              isRefreshingBalance ? "animate-spin" : ""
            }`}
          />
        </button>
      )}

      <div className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-2 py-1 font-mono text-[11px] text-brand sm:gap-2 sm:px-2.5 sm:py-1.5 sm:text-xs">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
        <span className="hidden sm:inline">
          {truncateAddress(address ?? "", 6, 4)}
        </span>
        <span className="sm:hidden">
          {truncateAddress(address ?? "", 4, 4)}
        </span>
        <button
          type="button"
          onClick={disconnect}
          title={t.wallet.disconnect}
          aria-label={t.wallet.disconnect}
          className="text-brand/75 transition hover:text-white"
        >
          <LogOut className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        </button>
      </div>
    </div>
  );
}
