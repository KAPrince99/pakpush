-- Durable Prepare Content drafts for the Buffer push sheet.
-- Separate from buffer_publish_operations (those rows are Queue/Schedule sends).
-- Service role writes; RLS on with no client policies (same pattern as publish ops).

create table if not exists public.prepare_content_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  status text not null default 'draft',
  selected_channel_ids text[] not null default '{}',
  edit_separately boolean not null default false,
  channels jsonb not null default '{}'::jsonb,
  product_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prepare_content_drafts_status_check check (status = 'draft'),
  constraint prepare_content_drafts_channels_object check (
    jsonb_typeof(channels) = 'object'
  )
);

create index if not exists prepare_content_drafts_user_updated_idx
  on public.prepare_content_drafts (user_id, updated_at desc);

alter table public.prepare_content_drafts enable row level security;

revoke all on table public.prepare_content_drafts from anon, authenticated;
