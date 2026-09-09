-- ApplyAI jobs, applications, and job analyses.

do $$ begin
  create type public.apply_application_status as enum (
    'interested',
    'applied',
    'interview',
    'rejected',
    'offer'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.apply_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  company text not null,
  location text,
  url text,
  description text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apply_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  job_id uuid not null references public.apply_jobs (id) on delete cascade,
  status public.apply_application_status not null default 'interested',
  notes text not null default '',
  fit_score numeric(5, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apply_job_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  application_id uuid not null unique references public.apply_applications (id) on delete cascade,
  job_id uuid not null references public.apply_jobs (id) on delete cascade,
  content jsonb not null,
  model text not null,
  prompt_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists apply_jobs_user_id_created_at_idx
  on public.apply_jobs (user_id, created_at desc);

create index if not exists apply_applications_user_id_created_at_idx
  on public.apply_applications (user_id, created_at desc);

create index if not exists apply_job_analyses_user_id_idx
  on public.apply_job_analyses (user_id);

do $$
declare
  tables text[] := array[
    'apply_jobs',
    'apply_applications',
    'apply_job_analyses'
  ];
  t text;
  owner_sql text :=
    'user_id in (select id from public.users where clerk_id = auth.jwt() ->> ''sub'')';
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for select using (%s)',
      t || '_select_own', t, owner_sql
    );

    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format(
      'create policy %I on public.%I for insert with check (%s)',
      t || '_insert_own', t, owner_sql
    );

    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format(
      'create policy %I on public.%I for update using (%s) with check (%s)',
      t || '_update_own', t, owner_sql, owner_sql
    );

    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format(
      'create policy %I on public.%I for delete using (%s)',
      t || '_delete_own', t, owner_sql
    );
  end loop;
end $$;
