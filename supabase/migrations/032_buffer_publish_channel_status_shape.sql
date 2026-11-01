-- A channel row can claim only the outcome its columns support.
-- Succeeded requires the Buffer post id and no error. Failed requires an
-- error and no post id. Pending and unknown have no post id, so an
-- unconfirmed result cannot be stored as a success.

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
      status in ('pending', 'unknown')
      and buffer_post_id is null
    )
  );
