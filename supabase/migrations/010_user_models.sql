-- User-saved model presets (from Model Generation outputs).
-- Served alongside the built-in catalog in Try-On and Reference.

create table if not exists public.user_models (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  slug text not null,
  image_url text not null,
  source_model_generation_id uuid references public.model_generations (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_models_user_id_slug_key unique (user_id, slug)
);

create index if not exists user_models_user_id_created_at_idx
  on public.user_models (user_id, created_at desc);

alter table public.user_models enable row level security;

drop policy if exists "user_models_select_own" on public.user_models;
create policy "user_models_select_own"
  on public.user_models for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_models_insert_own" on public.user_models;
create policy "user_models_insert_own"
  on public.user_models for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "user_models_delete_own" on public.user_models;
create policy "user_models_delete_own"
  on public.user_models for delete
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
