-- ApplyAI master profile (source of truth for later generation).
-- Jobs, analyses, and documents are intentionally deferred.

do $$ begin
  create type public.apply_skill_category as enum (
    'language',
    'framework',
    'tool',
    'domain',
    'soft'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.apply_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id) on delete cascade,
  full_name text,
  email text,
  phone text,
  location text,
  headline text,
  professional_summary text,
  linkedin_url text,
  github_url text,
  portfolio_url text,
  website_url text,
  source_cv_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apply_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  profile_id uuid not null references public.apply_profiles (id) on delete cascade,
  company text not null,
  title text not null,
  location text,
  start_date text,
  end_date text,
  is_current boolean not null default false,
  bullets text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint apply_experiences_start_date_format
    check (start_date is null or start_date ~ '^\d{4}-\d{2}$'),
  constraint apply_experiences_end_date_format
    check (end_date is null or end_date ~ '^\d{4}-\d{2}$')
);

create table if not exists public.apply_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  profile_id uuid not null references public.apply_profiles (id) on delete cascade,
  name text not null,
  description text,
  url text,
  technologies text[] not null default '{}',
  bullets text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apply_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  profile_id uuid not null references public.apply_profiles (id) on delete cascade,
  name text not null,
  category public.apply_skill_category not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apply_education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  profile_id uuid not null references public.apply_profiles (id) on delete cascade,
  institution text not null,
  degree text,
  field text,
  start_date text,
  end_date text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint apply_education_start_date_format
    check (start_date is null or start_date ~ '^\d{4}-\d{2}$'),
  constraint apply_education_end_date_format
    check (end_date is null or end_date ~ '^\d{4}-\d{2}$')
);

create table if not exists public.apply_certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  profile_id uuid not null references public.apply_profiles (id) on delete cascade,
  name text not null,
  issuer text,
  issued_on text,
  url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint apply_certifications_issued_on_format
    check (issued_on is null or issued_on ~ '^\d{4}-\d{2}$')
);

create index if not exists apply_experiences_profile_sort_idx
  on public.apply_experiences (profile_id, sort_order);
create index if not exists apply_projects_profile_sort_idx
  on public.apply_projects (profile_id, sort_order);
create index if not exists apply_skills_profile_sort_idx
  on public.apply_skills (profile_id, sort_order);
create index if not exists apply_education_profile_sort_idx
  on public.apply_education (profile_id, sort_order);
create index if not exists apply_certifications_profile_sort_idx
  on public.apply_certifications (profile_id, sort_order);

do $$
declare
  tables text[] := array[
    'apply_profiles',
    'apply_experiences',
    'apply_projects',
    'apply_skills',
    'apply_education',
    'apply_certifications'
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
