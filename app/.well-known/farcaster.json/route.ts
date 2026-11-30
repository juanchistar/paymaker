import { NextResponse } from "next/server";

const BASE_URL = "https://pay.blockmaker.xyz";

export async function GET() {
  const miniAppConfig = {
    version: "1",
    name: "PayMaker",
    subtitle: "Automated Payment Orders in USDC",
    description:
      "Órdenes de cobro automáticas en USDC sin custodia sobre Soneium (99% comercio / 1% comisión). Non-custodial automated USDC payment orders on Soneium.",
    homeUrl: BASE_URL,
    iconUrl: `${BASE_URL}/icon.svg`,
    imageUrl: `${BASE_URL}/images/paymaker_logo_neon.svg`,
    splashImageUrl: `${BASE_URL}/icon.svg`,
    splashBackgroundColor: "#07090E",
    primaryCategory: "finance",
    tags: ["payments", "usdc", "soneium", "checkout", "blockmaker"],
    tagline: "Automated Payment Orders",
    ogTitle: "PayMaker — Automated Payment Orders",
    ogDescription:
      "Non-custodial automated USDC payment orders on Soneium with atomic 99% / 1% split.",
    ogImageUrl: `${BASE_URL}/images/paymaker_logo_neon.svg`,
    buttonTitle: "Open PayMaker",
  };

  const manifest = {
    accountAssociation: {
      header: "",
      payload: "",
      signature: "",
    },
    miniapp: miniAppConfig,
    frame: miniAppConfig,
  };

  return NextResponse.json(manifest, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
