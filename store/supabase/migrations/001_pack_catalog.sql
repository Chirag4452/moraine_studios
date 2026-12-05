create table public.store_products (
  slug text primary key,
  position integer not null,
  product jsonb not null,
  check (product ? 'slug' and product->>'slug' = slug)
);
alter table public.store_products enable row level security;
revoke all on public.store_products from public, anon, authenticated;
grant select on public.store_products to anon, authenticated;
grant all on public.store_products to service_role;
create policy "Read store listings" on public.store_products
  for select to anon, authenticated using (true);

insert into storage.buckets (id, name, public)
values ('wallpaper-packs', 'wallpaper-packs', false);
