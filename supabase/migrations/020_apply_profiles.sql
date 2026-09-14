-- ApplyAI resume profile (one JSON document per user).

do $$ begin
  create table if not exists public.apply_profiles (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null unique references public.users (id) on delete cascade,
    content jsonb not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

  create index if not exists apply_profiles_user_id_idx
    on public.apply_profiles (user_id);

  alter table public.apply_profiles enable row level security;

  drop policy if exists "apply_profiles_select_own" on public.apply_profiles;
  create policy "apply_profiles_select_own"
    on public.apply_profiles for select
    using (
      user_id in (
        select id from public.users
        where clerk_id = auth.jwt() ->> 'sub'
      )
    );

  drop policy if exists "apply_profiles_insert_own" on public.apply_profiles;
  create policy "apply_profiles_insert_own"
    on public.apply_profiles for insert
    with check (
      user_id in (
        select id from public.users
        where clerk_id = auth.jwt() ->> 'sub'
      )
    );

  drop policy if exists "apply_profiles_update_own" on public.apply_profiles;
  create policy "apply_profiles_update_own"
    on public.apply_profiles for update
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

  drop policy if exists "apply_profiles_delete_own" on public.apply_profiles;
  create policy "apply_profiles_delete_own"
    on public.apply_profiles for delete
    using (
      user_id in (
        select id from public.users
        where clerk_id = auth.jwt() ->> 'sub'
      )
    );
end $$;
