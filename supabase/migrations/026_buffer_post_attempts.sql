-- One row per publish attempt. The service role writes it before Buffer
-- is called, then stores the Buffer post id. A repeated attempt id returns
-- that post instead of creating another one. A row with no post id means
-- the attempt is still in flight.

create table if not exists public.buffer_post_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  attempt_id uuid not null,
  buffer_post_id text,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  constraint buffer_post_attempts_user_attempt unique (user_id, attempt_id),
  constraint buffer_post_attempts_post_id_present check (
    buffer_post_id is null or char_length(buffer_post_id) >= 1
  )
);

alter table public.buffer_post_attempts enable row level security;

revoke all on table public.buffer_post_attempts from anon, authenticated;
