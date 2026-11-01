-- One row per channel inside a Queue or Schedule click. The service role
-- writes it. Row Level Security is on and there are no client policies.
-- Deleting the operation deletes these rows. One click cannot store the
-- same channel twice. Status shape is tightened in a later migration.

create table if not exists public.buffer_publish_channel_attempts (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.buffer_publish_operations (id) on delete cascade,
  channel_id text not null,
  status text not null default 'pending',
  buffer_post_id text,
  error_message text,
  created_at timestamptz not null default now(),
  constraint buffer_publish_channel_attempts_operation_channel unique (operation_id, channel_id),
  constraint buffer_publish_channel_attempts_channel_present check (
    char_length(channel_id) >= 1
  ),
  constraint buffer_publish_channel_attempts_status check (
    status in ('pending', 'succeeded', 'failed', 'unknown')
  ),
  constraint buffer_publish_channel_attempts_post_id_present check (
    buffer_post_id is null or char_length(buffer_post_id) >= 1
  ),
  constraint buffer_publish_channel_attempts_error_present check (
    error_message is null
    or (
      char_length(error_message) >= 1
      and char_length(error_message) <= 200
    )
  )
);

alter table public.buffer_publish_channel_attempts enable row level security;

revoke all on table public.buffer_publish_channel_attempts from anon, authenticated;
