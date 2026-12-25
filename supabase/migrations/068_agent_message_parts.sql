-- Assistant tool cards for Push chats. Content stays the text reply.

alter table public.agent_messages
  add column if not exists parts jsonb not null default '[]'::jsonb;

alter table public.agent_messages
  drop constraint if exists agent_messages_parts_is_array;

alter table public.agent_messages
  add constraint agent_messages_parts_is_array
  check (jsonb_typeof(parts) = 'array');
