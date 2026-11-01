-- One row per Queue or Schedule click. The service role writes it.
-- Row Level Security is on and there are no client policies, so the anon
-- key cannot read this table. Closing the post sheet does not remove the
-- row. The same photos are found later by image_key, which is those URLs
-- in one fixed order. Channel results are a later table.

create table if not exists public.buffer_publish_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  caption text not null,
  image_urls text[] not null,
  image_key text not null,
  mode text not null,
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  constraint buffer_publish_operations_caption_length check (
    char_length(caption) <= 2200
  ),
  constraint buffer_publish_operations_images_present check (
    cardinality(image_urls) >= 1
    and char_length(image_key) >= 1
  ),
  constraint buffer_publish_operations_mode check (
    mode in ('queue', 'schedule')
  ),
  constraint buffer_publish_operations_schedule check (
    (mode = 'queue' and scheduled_at is null)
    or (mode = 'schedule' and scheduled_at is not null)
  )
);

alter table public.buffer_publish_operations enable row level security;

revoke all on table public.buffer_publish_operations from anon, authenticated;
