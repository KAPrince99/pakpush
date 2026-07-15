-- Reference Studio: scene-locked try-on (reference photo + model + product).
-- Reuses public.generation_status and public.model_source.

create table if not exists public.reference_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  reference_image_url text not null,
  product_ref text not null,
  model_ref text not null,
  model_source public.model_source not null,
  model_image_url text not null,
  status public.generation_status not null default 'pending',
  output_url text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists reference_generations_user_id_created_at_idx
  on public.reference_generations (user_id, created_at desc);

create index if not exists reference_generations_status_idx
  on public.reference_generations (status)
  where status in ('pending', 'processing');

alter table public.reference_generations enable row level security;

drop policy if exists "reference_generations_select_own" on public.reference_generations;
create policy "reference_generations_select_own"
  on public.reference_generations for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "reference_generations_insert_own" on public.reference_generations;
create policy "reference_generations_insert_own"
  on public.reference_generations for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
