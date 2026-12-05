-- Fix: 058 updated status_shape but left the original status check from 031,
-- which still rejected status = 'sending' and caused false publish failures.

alter table public.buffer_publish_channel_attempts
  drop constraint if exists buffer_publish_channel_attempts_status;

alter table public.buffer_publish_channel_attempts
  drop constraint if exists buffer_publish_channel_attempts_status_shape;

alter table public.buffer_publish_channel_attempts
  add constraint buffer_publish_channel_attempts_status check (
    status in ('pending', 'sending', 'succeeded', 'failed', 'unknown')
  );

alter table public.buffer_publish_channel_attempts
  add constraint buffer_publish_channel_attempts_status_shape check (
    (
      status = 'succeeded'
      and buffer_post_id is not null
      and error_message is null
    )
    or (
      status = 'failed'
      and buffer_post_id is null
      and error_message is not null
    )
    or (
      status in ('pending', 'sending', 'unknown')
      and buffer_post_id is null
    )
  );
