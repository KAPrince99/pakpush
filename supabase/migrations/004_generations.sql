do $$ begin
  create type public.generation_status as enum (
    'pending',
    'processing',
    'completed',
    'failed'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.model_source as enum (
    'preset',
    'upload'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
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

create index if not exists generations_user_id_created_at_idx
  on public.generations (user_id, created_at desc);

create index if not exists generations_status_idx
  on public.generations (status)
  where status in ('pending', 'processing');

alter table public.generations enable row level security;

drop policy if exists "generations_select_own" on public.generations;
create policy "generations_select_own"
  on public.generations for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "generations_insert_own" on public.generations;
create policy "generations_insert_own"
  on public.generations for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
