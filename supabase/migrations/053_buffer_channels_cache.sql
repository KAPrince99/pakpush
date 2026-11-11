-- Cache Buffer channel snapshots on the connection row so shell pages
-- do not need a live Buffer GraphQL call for every load.
-- channels_fetched_at is null until the first successful channel list.

alter table public.buffer_connections
  add column if not exists channels jsonb not null default '[]'::jsonb;

alter table public.buffer_connections
  add column if not exists channels_fetched_at timestamptz;

comment on column public.buffer_connections.channels is
  'Cached Buffer channel list for this connection (JSON array).';

comment on column public.buffer_connections.channels_fetched_at is
  'When channels was last refreshed from Buffer. Null means never fetched.';
