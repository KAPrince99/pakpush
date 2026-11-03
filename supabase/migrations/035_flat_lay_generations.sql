-- Flat Lay: garment → product flat-lay photo (v1: top front).
-- The job row is created pending/preparing before files are uploaded.

alter type public.project_tool add value if not exists 'flat_lay';

do $$ begin
  create type public.flat_lay_generation_stage as enum (
    'preparing',
    'generating',
    'saving'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.flat_lay_generation_error_code as enum (
    'validation',
    'upload',
    'prompt',
    'provider',
    'save',
    'network'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.flat_lay_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  project_id uuid references public.projects (id),
  top_front_url text,
  top_back_url text,
  bottom_front_url text,
  bottom_back_url text,
  status public.generation_status not null default 'pending',
  stage public.flat_lay_generation_stage not null default 'preparing',
  output_url text,
  error text,
  error_code public.flat_lay_generation_error_code,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint flat_lay_generations_top_back_requires_front check (
    top_back_url is null or top_front_url is not null
  ),
  constraint flat_lay_generations_bottom_back_requires_front check (
    bottom_back_url is null or bottom_front_url is not null
  )
);

create index if not exists flat_lay_generations_user_id_created_at_idx
  on public.flat_lay_generations (user_id, created_at desc);

create index if not exists flat_lay_generations_status_idx
  on public.flat_lay_generations (status)
  where status in ('pending', 'processing');

create index if not exists flat_lay_generations_project_id_idx
  on public.flat_lay_generations (project_id);

alter table public.flat_lay_generations enable row level security;

drop policy if exists "flat_lay_generations_select_own"
  on public.flat_lay_generations;
create policy "flat_lay_generations_select_own"
  on public.flat_lay_generations for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "flat_lay_generations_insert_own"
  on public.flat_lay_generations;
create policy "flat_lay_generations_insert_own"
  on public.flat_lay_generations for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
