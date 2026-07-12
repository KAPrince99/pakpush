-- Model Generation studio: portrait outputs from a source upload.
-- Reuses public.generation_status; no product_ref (try-on-specific).

create table if not exists public.model_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  source_image_url text not null,
  status public.generation_status not null default 'pending',
  output_url text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists model_generations_user_id_created_at_idx
  on public.model_generations (user_id, created_at desc);

create index if not exists model_generations_status_idx
  on public.model_generations (status)
  where status in ('pending', 'processing');

alter table public.model_generations enable row level security;

drop policy if exists "model_generations_select_own" on public.model_generations;
create policy "model_generations_select_own"
  on public.model_generations for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "model_generations_insert_own" on public.model_generations;
create policy "model_generations_insert_own"
  on public.model_generations for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
