import { NextResponse } from "next/server";

const BASE_URL = "https://pay.blockmaker.xyz";

export async function GET() {
  const frameConfig = {
    version: "1",
    name: "PayMaker",
    subtitle: "Automated Payment Orders in USDC",
    description:
      "Órdenes de cobro automáticas en USDC sin custodia sobre Soneium (99% comercio / 1% comisión). Non-custodial automated USDC payment orders on Soneium.",
    homeUrl: BASE_URL,
    iconUrl: `${BASE_URL}/images/paymaker-icon-1024.png`,
    splashImageUrl: `${BASE_URL}/images/paymaker-splash-200.png`,
    splashBackgroundColor: "#07090E",
    heroImageUrl: `${BASE_URL}/images/paymaker-hero-1200x630.png`,
    imageUrl: `${BASE_URL}/images/paymaker-hero-1200x630.png`,
    primaryCategory: "finance",
    tags: ["payments", "usdc", "soneium", "checkout", "blockmaker"],
    tagline: "Automated Payment Orders",
    ogTitle: "PayMaker — Automated Payment Orders",
    ogDescription:
      "Non-custodial automated USDC payment orders on Soneium with atomic 99% / 1% split.",
    ogImageUrl: `${BASE_URL}/images/paymaker-hero-1200x630.png`,
    buttonTitle: "Open PayMaker",
    // Startale Extension properties
    screenCompatibility: {
      desktop: true,
      landscapeOnly: false,
    },
    featuredBannerImageUrl: `${BASE_URL}/images/paymaker-banner-2400x1260.png`,
  };

  const manifest = {
    accountAssociation: {
      header: "",
      payload: "",
      signature: "",
    },
    frame: frameConfig,
  };

  return NextResponse.json(manifest, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
