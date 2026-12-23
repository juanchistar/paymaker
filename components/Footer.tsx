"use client";

import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-white/[0.07] bg-surface-elevated/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-3">
            <BrandLogo />
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
              {t.footer.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <Link href="/dashboard" className="transition hover:text-white">
              {t.footer.dashboard}
            </Link>
            <a
              href="/docs/paymaker-whitepaper-v2-es.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-usdc"
            >
              {t.footer.whitepaperEs}
            </a>
            <a
              href="/docs/paymaker-whitepaper-v2-en.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-usdc"
            >
              {t.footer.whitepaperEn}
            </a>
            <a
              href="mailto:paymaker@cortantescreativos.com.ar"
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-brand"
            >
              <Mail className="h-3.5 w-3.5 text-brand" />
              <span>{t.footer.contactLabel}</span>
              <span className="font-mono text-[11px]">
                paymaker@cortantescreativos.com.ar
              </span>
            </a>
            <a
              href="https://blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand"
            >
              {t.footer.ecosystem}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://app.blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand"
            >
              BlockMaker dApp
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://play.blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand"
            >
              AniMaker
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
            {t.footer.builtBy}{" "}
            <a
              href="https://blockmaker.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 underline decoration-white/20 underline-offset-4 transition hover:text-brand"
            >
              blockmaker.xyz
            </a>{" "}
            · {t.footer.networkTag}
          </span>
        </div>
      </div>
    </footer>
  );
}
