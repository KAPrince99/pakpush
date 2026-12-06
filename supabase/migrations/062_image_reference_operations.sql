-- Idempotent Image Reference create/retry requests.
-- One row per (user_id, idempotency_key). Points at generation_id on success.
-- Service role writes; RLS on with no client policies.

create table if not exists public.image_reference_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  idempotency_key text not null,
  input_fingerprint text not null,
  kind text not null,
  status text not null default 'pending',
  generation_id uuid null references public.image_reference_generations (id) on delete set null,
  error_code text null,
  error_message text null,
  actor_kind text not null,
  actor_source text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint image_reference_operations_kind_check check (
    kind in ('create', 'retry')
  ),
  constraint image_reference_operations_status_check check (
    status in ('pending', 'succeeded', 'failed')
  ),
  constraint image_reference_operations_idempotency_key_nonempty check (
    char_length(trim(idempotency_key)) > 0
  ),
  constraint image_reference_operations_fingerprint_nonempty check (
    char_length(trim(input_fingerprint)) > 0
  ),
  constraint image_reference_operations_actor_kind_check check (
    actor_kind in ('user', 'agent', 'system')
  ),
  constraint image_reference_operations_actor_source_check check (
    actor_source in ('ui', 'api', 'queue', 'webhook')
  ),
  constraint image_reference_operations_user_idempotency_key_unique unique (
    user_id,
    idempotency_key
  )
);

create index if not exists image_reference_operations_user_updated_idx
  on public.image_reference_operations (user_id, updated_at desc);

alter table public.image_reference_operations enable row level security;

revoke all on table public.image_reference_operations from anon, authenticated;
