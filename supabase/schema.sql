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

-- Permisos necesarios para operar desde el frontend con la publishable/anon key
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.paymaker_orders to anon, authenticated;

alter table public.paymaker_orders enable row level security;

drop policy if exists "paymaker_orders_select_all" on public.paymaker_orders;
create policy "paymaker_orders_select_all"
  on public.paymaker_orders for select
  to anon, authenticated
  using (true);

drop policy if exists "paymaker_orders_insert_all" on public.paymaker_orders;
create policy "paymaker_orders_insert_all"
  on public.paymaker_orders for insert
  to anon, authenticated
  with check (true);

drop policy if exists "paymaker_orders_update_pending" on public.paymaker_orders;
create policy "paymaker_orders_update_pending"
  on public.paymaker_orders for update
  to anon, authenticated
  using (status = 'pending')
  with check (status in ('paid', 'expired'));
