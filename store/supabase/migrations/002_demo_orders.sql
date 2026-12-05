create table if not exists public.demo_orders (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  receipt_sent_at timestamptz
);
create index if not exists demo_orders_user_date on public.demo_orders(user_id, created_at desc);
alter table public.demo_orders enable row level security;
revoke all on public.demo_orders from public, anon, authenticated;
grant select on public.demo_orders to authenticated;
grant select, insert, update on public.demo_orders to service_role;
drop policy if exists read_own_demo_orders on public.demo_orders;
create policy read_own_demo_orders on public.demo_orders for select to authenticated
using (user_id = (select auth.uid()));
