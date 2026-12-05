-- Idempotent AI caption operations.
-- One row per (user_id, idempotency_key). Credit generation_id = id.
-- Service role writes; RLS on with no client policies.

create table if not exists public.caption_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  idempotency_key text not null,
  input_fingerprint text not null,
  status text not null default 'pending',
  caption text null,
  error_code text null,
  error_message text null,
  actor_kind text not null,
  actor_source text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint caption_operations_status_check check (
    status in ('pending', 'succeeded', 'failed')
  ),
  constraint caption_operations_idempotency_key_nonempty check (
    char_length(trim(idempotency_key)) > 0
  ),
  constraint caption_operations_fingerprint_nonempty check (
    char_length(trim(input_fingerprint)) > 0
  ),
  constraint caption_operations_actor_kind_check check (
    actor_kind in ('user', 'agent', 'system')
  ),
  constraint caption_operations_actor_source_check check (
    actor_source in ('ui', 'api', 'queue', 'webhook')
  ),
  constraint caption_operations_user_idempotency_key_unique unique (
    user_id,
    idempotency_key
  )
);

create index if not exists caption_operations_user_updated_idx
  on public.caption_operations (user_id, updated_at desc);

alter table public.caption_operations enable row level security;

revoke all on table public.caption_operations from anon, authenticated;
