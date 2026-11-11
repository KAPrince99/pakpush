-- Per-user Brand house defaults (studio background + house model).

create table if not exists public.user_brand_settings (
  user_id uuid primary key references public.users (id) on delete cascade,
  background_preset text null,
  model_id text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_brand_settings_background_preset_check
    check (
      background_preset is null
      or background_preset in (
        'white',
        'soft_grey',
        'ivory',
        'terracotta',
        'soft_black'
      )
    )
);

alter table public.user_brand_settings enable row level security;

drop policy if exists "user_brand_settings_select_own" on public.user_brand_settings;
create policy "user_brand_settings_select_own"
  on public.user_brand_settings for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_brand_settings_insert_own" on public.user_brand_settings;
create policy "user_brand_settings_insert_own"
  on public.user_brand_settings for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_brand_settings_update_own" on public.user_brand_settings;
create policy "user_brand_settings_update_own"
  on public.user_brand_settings for update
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

drop policy if exists "user_brand_settings_delete_own" on public.user_brand_settings;
create policy "user_brand_settings_delete_own"
  on public.user_brand_settings for delete
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
