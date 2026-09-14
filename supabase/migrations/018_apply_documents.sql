-- Tailored CV documents for ApplyAI.

do $$ begin
  create type public.apply_document_kind as enum ('cv');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.apply_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  application_id uuid not null references public.apply_applications (id) on delete cascade,
  kind public.apply_document_kind not null,
  content jsonb not null,
  model text not null,
  prompt_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint apply_documents_application_kind_key unique (application_id, kind)
);

create index if not exists apply_documents_user_id_idx
  on public.apply_documents (user_id);

alter table public.apply_documents enable row level security;

drop policy if exists "apply_documents_select_own" on public.apply_documents;
create policy "apply_documents_select_own"
  on public.apply_documents for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "apply_documents_insert_own" on public.apply_documents;
create policy "apply_documents_insert_own"
  on public.apply_documents for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "apply_documents_update_own" on public.apply_documents;
create policy "apply_documents_update_own"
  on public.apply_documents for update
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

drop policy if exists "apply_documents_delete_own" on public.apply_documents;
create policy "apply_documents_delete_own"
  on public.apply_documents for delete
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
