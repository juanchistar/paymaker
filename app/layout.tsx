import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { WalletProvider } from "@/components/WalletProvider";
import { LanguageProvider } from "@/lib/i18n";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const FRAME_EMBED = {
  version: "1",
  imageUrl: "https://pay.blockmaker.xyz/images/paymaker-hero-1200x630.png",
  button: {
    title: "Open PayMaker",
    action: {
      type: "launch_frame",
      name: "PayMaker",
      url: "https://pay.blockmaker.xyz",
      splashImageUrl:
        "https://pay.blockmaker.xyz/images/paymaker-splash-200.png",
      splashBackgroundColor: "#07090E",
    },
  },
};

const MINIAPP_EMBED = {
  ...FRAME_EMBED,
  button: {
    ...FRAME_EMBED.button,
    action: {
      ...FRAME_EMBED.button.action,
      type: "launch_miniapp",
    },
  },
};

export const metadata: Metadata = {
  title: "PayMaker — Órdenes de cobro automáticas en USDC",
  description:
    "Creá órdenes de cobro en USDC sin custodia sobre Soneium. Reparto automático 99% comercio / 1% comisión, recibos digitales y webhooks en tiempo real. Parte del ecosistema BlockMaker.",
  metadataBase: new URL("https://pay.blockmaker.xyz"),
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  openGraph: {
    title: "PayMaker — Automated Payment Orders",
    description:
      "Non-custodial automated USDC payment orders on Soneium with atomic 99% / 1% split.",
    url: "https://pay.blockmaker.xyz",
    images: ["https://pay.blockmaker.xyz/images/paymaker-hero-1200x630.png"],
  },
  other: {
    "fc:frame": JSON.stringify(FRAME_EMBED),
    "fc:miniapp": JSON.stringify(MINIAPP_EMBED),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen overflow-x-clip bg-surface font-sans text-slate-100">
        <LanguageProvider>
          <WalletProvider>{children}</WalletProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
