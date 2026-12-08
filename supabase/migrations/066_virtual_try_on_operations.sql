-- Idempotent Virtual Try-On create/retry requests.
-- One row per (user_id, idempotency_key). Points at generation_id on success.
-- Service role writes; RLS on with no client policies.

create table if not exists public.virtual_try_on_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  idempotency_key text not null,
  input_fingerprint text not null,
  kind text not null,
  status text not null default 'pending',
  generation_id uuid null references public.virtual_try_on_generations (id) on delete set null,
  error_code text null,
  error_message text null,
  actor_kind text not null,
  actor_source text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint virtual_try_on_operations_kind_check check (
    kind in ('create', 'retry')
  ),
  constraint virtual_try_on_operations_status_check check (
    status in ('pending', 'succeeded', 'failed')
  ),
  constraint virtual_try_on_operations_idempotency_key_nonempty check (
    char_length(trim(idempotency_key)) > 0
  ),
  constraint virtual_try_on_operations_fingerprint_nonempty check (
    char_length(trim(input_fingerprint)) > 0
  ),
  constraint virtual_try_on_operations_actor_kind_check check (
    actor_kind in ('user', 'agent', 'system')
  ),
  constraint virtual_try_on_operations_actor_source_check check (
    actor_source in ('ui', 'api', 'queue', 'webhook')
  ),
  constraint virtual_try_on_operations_user_idempotency_key_unique unique (
    user_id,
    idempotency_key
  )
);

create index if not exists virtual_try_on_operations_user_updated_idx
  on public.virtual_try_on_operations (user_id, updated_at desc);

alter table public.virtual_try_on_operations enable row level security;

revoke all on table public.virtual_try_on_operations from anon, authenticated;
