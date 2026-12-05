-- Request receipts for Buffer publish/cancel idempotency.
-- Existing operations/attempts remain the send ledger.
-- Service role writes; RLS on with no client policies.

create table if not exists public.buffer_publish_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  idempotency_key text not null,
  kind text not null,
  input_fingerprint text not null,
  status text not null default 'pending',
  result_json jsonb null,
  error_code text null,
  error_message text null,
  actor_kind text not null,
  actor_source text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint buffer_publish_requests_kind_check check (
    kind in ('publish', 'cancel')
  ),
  constraint buffer_publish_requests_status_check check (
    status in ('pending', 'succeeded', 'failed')
  ),
  constraint buffer_publish_requests_idempotency_key_nonempty check (
    char_length(trim(idempotency_key)) > 0
  ),
  constraint buffer_publish_requests_fingerprint_nonempty check (
    char_length(trim(input_fingerprint)) > 0
  ),
  constraint buffer_publish_requests_actor_kind_check check (
    actor_kind in ('user', 'agent', 'system')
  ),
  constraint buffer_publish_requests_actor_source_check check (
    actor_source in ('ui', 'api', 'queue', 'webhook')
  ),
  constraint buffer_publish_requests_user_idempotency_key_unique unique (
    user_id,
    idempotency_key
  )
);

create index if not exists buffer_publish_requests_user_updated_idx
  on public.buffer_publish_requests (user_id, updated_at desc);

alter table public.buffer_publish_requests enable row level security;

revoke all on table public.buffer_publish_requests from anon, authenticated;

alter table public.buffer_publish_operations
  add column if not exists request_id uuid null
    references public.buffer_publish_requests (id) on delete set null;

create index if not exists buffer_publish_operations_request_id_idx
  on public.buffer_publish_operations (request_id)
  where request_id is not null;

alter table public.buffer_publish_channel_attempts
  add column if not exists hidden_at timestamptz null;

alter table public.buffer_publish_channel_attempts
  add column if not exists cancelled_at timestamptz null;

create index if not exists buffer_publish_channel_attempts_visible_succeeded_idx
  on public.buffer_publish_channel_attempts (created_at desc)
  where status = 'succeeded' and hidden_at is null;

-- Allow atomic pending -> sending claim before Buffer I/O.
-- Drop both the original status enum check (031) and the shape check (032).
alter table public.buffer_publish_channel_attempts
  drop constraint if exists buffer_publish_channel_attempts_status;

alter table public.buffer_publish_channel_attempts
  drop constraint if exists buffer_publish_channel_attempts_status_shape;

alter table public.buffer_publish_channel_attempts
  add constraint buffer_publish_channel_attempts_status check (
    status in ('pending', 'sending', 'succeeded', 'failed', 'unknown')
  );

alter table public.buffer_publish_channel_attempts
  add constraint buffer_publish_channel_attempts_status_shape check (
    (
      status = 'succeeded'
      and buffer_post_id is not null
      and error_message is null
    )
    or (
      status = 'failed'
      and buffer_post_id is null
      and error_message is not null
    )
    or (
      status in ('pending', 'sending', 'unknown')
      and buffer_post_id is null
    )
  );
