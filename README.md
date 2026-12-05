# PayMaker

**PayMaker** is the non-custodial USDC payment router and checkout infrastructure of the **BlockMaker** ecosystem on **Soneium** (currently targeting Soneium Minato Testnet). It enables merchants and creators to create payment orders, settle on-chain via `PayMakerRouter`, and track order state with optional signed webhooks.

**Live:** https://pay.blockmaker.xyz

## Tech Stack

- **Frontend & API:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, Lucide React
- **Blockchain & Contracts:** `ethers` v6, Hardhat 2, `@nomicfoundation/hardhat-ethers`, `@openzeppelin/contracts` v5 (Solidity)
- **Database:** Supabase (`@supabase/supabase-js`)
- **Network:** Soneium Minato Testnet (Chain ID `1946`)

## Project Structure

```text
.
├── app/               # Next.js App Router pages, API routes, dashboard, and order checkout ([orderId])
├── components/        # Reusable UI components (Navbar, Footer, wallet & checkout views)
├── contracts/         # Solidity smart contracts (PayMakerRouter.sol, MockUSDC.sol)
├── lib/               # Supabase client, order store, and payment utilities
├── scripts/           # Hardhat deployment scripts (MockUSDC and PayMakerRouter)
├── supabase/          # Database schema / SQL migrations
├── public/            # Static images, icons, and assets
└── hardhat.config.js  # Hardhat network and compiler configuration
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

- `NEXT_PUBLIC_SONEIUM_RPC_URL`
- `NEXT_PUBLIC_SONEIUM_CHAIN_ID`
- `NEXT_PUBLIC_MOCK_USDC_ADDRESS`
- `NEXT_PUBLIC_USDC_ADDRESS`
- `NEXT_PUBLIC_PAYMAKER_ROUTER_ADDRESS`
- `PAYMAKER_FEE_RECIPIENT`
- `DEPLOYER_PRIVATE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `WEBHOOK_SECRET`

## Local Development

```bash
npm install
npm run dev
```

Additional scripts from `package.json`:

- `npm run build` — Build the Next.js application
- `npm run start` — Start the production Next.js server
- `npm run lint` — Run Next.js ESLint checks
- `npm run contracts:compile` — Compile Solidity contracts with Hardhat
- `npm run contracts:deploy:minato` — Deploy `MockUSDC` to Soneium Minato
- `npm run contracts:deploy:router:minato` — Deploy `PayMakerRouter` to Soneium Minato

## Official Links & Contact

- **Website:** https://pay.blockmaker.xyz
- **Ecosystem Portal:** https://blockmaker.xyz
- **Contact:** paymaker@cortantescreativos.com.ar
