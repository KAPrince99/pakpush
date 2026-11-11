-- Timeline reads for Media Posts (succeeded sends per user / channel).

create index if not exists buffer_publish_operations_user_created_idx
  on public.buffer_publish_operations (user_id, created_at desc);

create index if not exists buffer_publish_channel_attempts_succeeded_channel_created_idx
  on public.buffer_publish_channel_attempts (channel_id, created_at desc)
  where status = 'succeeded';

create index if not exists buffer_publish_channel_attempts_operation_status_idx
  on public.buffer_publish_channel_attempts (operation_id, status);
