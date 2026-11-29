-- ============================================================================
-- PayMaker (pay.blockmaker.xyz) — Esquema de base de datos Supabase
-- Tabla: public.paymaker_orders
-- ============================================================================

create table if not exists public.paymaker_orders (
  id text primary key,
  concept text not null,
  amount_usdc numeric not null,
  merchant_wallet text not null,
  webhook_url text,
  expires_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired')),
  tx_hash text,
  payer_wallet text,
  merchant_amount numeric,
  fee_amount numeric,
  chain_id integer not null default 1946,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_paymaker_orders_created_at
  on public.paymaker_orders (created_at desc);

create index if not exists idx_paymaker_orders_status
  on public.paymaker_orders (status);
