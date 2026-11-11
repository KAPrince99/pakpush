-- Per-user, per-studio onboarding dismiss state (skipped / completed).

create table if not exists public.studio_onboarding (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  studio_key text not null,
  status text not null default 'not_started',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint studio_onboarding_studio_key_check
    check (
      studio_key in (
        'flat_lay',
        'on_model',
        'image_reference',
        'buffer_post'
      )
    ),
  constraint studio_onboarding_status_check
    check (status in ('not_started', 'skipped', 'completed')),
  constraint studio_onboarding_user_studio_unique unique (user_id, studio_key)
);

create index if not exists studio_onboarding_user_id_idx
  on public.studio_onboarding (user_id);

alter table public.studio_onboarding enable row level security;

drop policy if exists "studio_onboarding_select_own" on public.studio_onboarding;
create policy "studio_onboarding_select_own"
  on public.studio_onboarding for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "studio_onboarding_insert_own" on public.studio_onboarding;
create policy "studio_onboarding_insert_own"
  on public.studio_onboarding for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "studio_onboarding_update_own" on public.studio_onboarding;
create policy "studio_onboarding_update_own"
  on public.studio_onboarding for update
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

drop policy if exists "studio_onboarding_delete_own" on public.studio_onboarding;
create policy "studio_onboarding_delete_own"
  on public.studio_onboarding for delete
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

comment on table public.studio_onboarding is
  'Per signed-in user onboarding state for each studio tour (skipped/completed).';
