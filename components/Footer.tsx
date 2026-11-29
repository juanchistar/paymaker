import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-surface-elevated/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-3">
            <BrandLogo />
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
              Órdenes de cobro automáticas en USDC sin custodia. Liquidación
              directa 99% comercio / 1% protocolo sobre Soneium, recibos
              verificables y webhooks en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <Link href="/dashboard" className="transition hover:text-white">
              Dashboard
            </Link>
            <a
              href="https://blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand"
            >
              Ecosistema BlockMaker
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 font-mono text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <span>
            © {new Date().getFullYear()} PayMaker ·{" "}
            <span className="text-slate-400">pay.blockmaker.xyz</span>
          </span>
          <span>
            Construido por{" "}
            <a
              href="https://blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 underline decoration-white/20 underline-offset-4 transition hover:text-brand"
            >
              blockmaker.xyz
            </a>{" "}
            · Soneium Minato Testnet (Chain ID 1946)
          </span>
        </div>
      </div>
    </footer>
  );
}
