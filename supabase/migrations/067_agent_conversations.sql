-- Saved seller agent chats. Service role writes; RLS on with no client policies.

create table if not exists public.agent_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null default 'New chat',
  active_job_id uuid null,
  draft_id uuid null,
  activity_text text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_conversations_title_nonempty check (
    char_length(trim(title)) > 0
  )
);

create index if not exists agent_conversations_user_updated_idx
  on public.agent_conversations (user_id, updated_at desc);

create table if not exists public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.agent_conversations (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint agent_messages_role_check check (role in ('user', 'assistant')),
  constraint agent_messages_content_nonempty check (
    char_length(trim(content)) > 0
  )
);

create index if not exists agent_messages_conversation_created_idx
  on public.agent_messages (conversation_id, created_at);

alter table public.agent_conversations enable row level security;
alter table public.agent_messages enable row level security;

revoke all on table public.agent_conversations from anon, authenticated;
revoke all on table public.agent_messages from anon, authenticated;
