-- Latest Queue or Schedule click for one user and one set of photos.
-- image_key is those photo URLs in one fixed order. The newest row is
-- first, so reopening the sheet is a single lookup.

create index if not exists buffer_publish_operations_user_image_created_idx
  on public.buffer_publish_operations (user_id, image_key, created_at desc);
