-- One Buffer account per signed-in user. Tokens are server-only.
-- Row Level Security is on and there are no client policies, so the anon
-- key cannot read this table. The service role writes it and always
-- scopes the row to the Clerk user who approved Buffer.

create table if not exists public.buffer_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  buffer_account_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint buffer_connections_values_present check (
    char_length(access_token) >= 1
    and char_length(refresh_token) >= 1
    and char_length(buffer_account_id) >= 1
  )
);

alter table public.buffer_connections enable row level security;

revoke all on table public.buffer_connections from anon, authenticated;
