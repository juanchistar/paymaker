import { NextResponse } from "next/server";

const BASE_URL = "https://pay.blockmaker.xyz";

export async function GET() {
  const frameConfig = {
    version: "1",
    name: "PayMaker",
    subtitle: "Automated Payment Orders (Minato Testnet · mUSDC)",
    description:
      "Non-custodial automated payment orders on Soneium (Minato Testnet · mUSDC) with atomic 99% merchant / 1% fee split.",
    homeUrl: BASE_URL,
    iconUrl: `${BASE_URL}/images/paymaker-icon-1024.png`,
    splashImageUrl: `${BASE_URL}/images/paymaker-splash-200.png`,
    splashBackgroundColor: "#07090E",
    heroImageUrl: `${BASE_URL}/images/paymaker-hero-1200x630.png`,
    imageUrl: `${BASE_URL}/images/paymaker-hero-1200x630.png`,
    primaryCategory: "finance",
    tags: ["payments", "usdc", "soneium", "checkout", "blockmaker"],
    tagline: "Automated Payment Orders",
    ogTitle: "PayMaker — Automated Payment Orders (Minato Testnet · mUSDC)",
    ogDescription:
      "Non-custodial automated payment orders on Soneium (Minato Testnet · mUSDC) with atomic 99% / 1% split.",
    ogImageUrl: `${BASE_URL}/images/paymaker-hero-1200x630.png`,
    buttonTitle: "Open PayMaker",
  };

  const manifest = {
    accountAssociation: {
      header: process.env.FARCASTER_ACCOUNT_ASSOCIATION_HEADER || "",
      payload: process.env.FARCASTER_ACCOUNT_ASSOCIATION_PAYLOAD || "",
      signature: process.env.FARCASTER_ACCOUNT_ASSOCIATION_SIGNATURE || "",
    },
    frame: frameConfig,
    miniapp: frameConfig,
    startale: {
      screenCompatibility: {
        desktop: true,
        landscapeOnly: false,
      },
      featuredBannerImageUrl: `${BASE_URL}/images/paymaker-banner-2400x1260.png`,
    },
  };

  return NextResponse.json(manifest, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
