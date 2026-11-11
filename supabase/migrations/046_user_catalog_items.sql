-- Seller catalog inventory (what the user sells).

create table if not exists public.user_catalog_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  type text not null,
  image_url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_catalog_items_name_nonempty check (char_length(trim(name)) > 0),
  constraint user_catalog_items_type_check
    check (type in ('product', 'top', 'bottom'))
);

create index if not exists user_catalog_items_user_created_idx
  on public.user_catalog_items (user_id, created_at desc);

alter table public.user_catalog_items enable row level security;

drop policy if exists "user_catalog_items_select_own" on public.user_catalog_items;
create policy "user_catalog_items_select_own"
  on public.user_catalog_items for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_catalog_items_insert_own" on public.user_catalog_items;
create policy "user_catalog_items_insert_own"
  on public.user_catalog_items for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_catalog_items_update_own" on public.user_catalog_items;
create policy "user_catalog_items_update_own"
  on public.user_catalog_items for update
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  )
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_catalog_items_delete_own" on public.user_catalog_items;
create policy "user_catalog_items_delete_own"
  on public.user_catalog_items for delete
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
