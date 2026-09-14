-- ApplyAI saved tailored CVs (one PDF per generate).

do $$ begin
  create table if not exists public.apply_cvs (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.users (id) on delete cascade,
    job_title text not null,
    company text not null,
    file_name text not null,
    pdf_base64 text not null,
    created_at timestamptz not null default now()
  );

  create index if not exists apply_cvs_user_created_idx
    on public.apply_cvs (user_id, created_at desc);

  alter table public.apply_cvs enable row level security;

  drop policy if exists "apply_cvs_select_own" on public.apply_cvs;
  create policy "apply_cvs_select_own"
    on public.apply_cvs for select
    using (
      user_id in (
        select id from public.users
        where clerk_id = auth.jwt() ->> 'sub'
      )
    );

  drop policy if exists "apply_cvs_insert_own" on public.apply_cvs;
  create policy "apply_cvs_insert_own"
    on public.apply_cvs for insert
    with check (
      user_id in (
        select id from public.users
        where clerk_id = auth.jwt() ->> 'sub'
      )
    );

  drop policy if exists "apply_cvs_delete_own" on public.apply_cvs;
  create policy "apply_cvs_delete_own"
    on public.apply_cvs for delete
    using (
      user_id in (
        select id from public.users
        where clerk_id = auth.jwt() ->> 'sub'
      )
    );
end $$;
