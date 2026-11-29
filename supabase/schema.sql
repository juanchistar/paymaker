-- ============================================================================
-- PayMaker (pay.blockmaker.xyz) — Esquema de base de datos Supabase
-- Tabla: public.paymaker_orders
-- ============================================================================

create table if not exists public.paymaker_orders (
  order_id text primary key,
  amount_usdc numeric(18, 6) not null,
  concept text not null,
  merchant_wallet text not null,
  webhook_url text,
  expiration_label text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired')),
  network text not null default 'Soneium Minato Testnet · Chain ID 1946',
  chain_id integer not null default 1946,
  tx_hash text,
  payer_wallet text,
  merchant_amount numeric(18, 6),
  fee_amount numeric(18, 6),
  paid_at timestamptz
);

create index if not exists idx_paymaker_orders_created_at
  on public.paymaker_orders (created_at desc);

create index if not exists idx_paymaker_orders_status
  on public.paymaker_orders (status);
