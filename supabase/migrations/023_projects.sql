-- Named studio projects. A row is created on first generate, not when the
-- user opens a tool. Existing outfit jobs stay without a project_id.

do $$ begin
  create type public.project_tool as enum ('outfit');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  tool public.project_tool not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_name_length check (
    char_length(btrim(name)) >= 1
    and char_length(name) <= 80
  )
);

create index if not exists projects_user_id_created_at_idx
  on public.projects (user_id, created_at desc);

create index if not exists projects_user_id_tool_idx
  on public.projects (user_id, tool);

alter table public.projects enable row level security;

drop policy if exists "projects_select_own" on public.projects;
create policy "projects_select_own"
  on public.projects for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "projects_insert_own" on public.projects;
create policy "projects_insert_own"
  on public.projects for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own"
  on public.projects for update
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

alter table public.outfit_reference_generations
  add column if not exists project_id uuid references public.projects (id);

create index if not exists outfit_reference_generations_project_id_idx
  on public.outfit_reference_generations (project_id);
