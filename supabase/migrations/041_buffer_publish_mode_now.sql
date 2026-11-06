-- Post now uses Buffer shareNow (instant). Drop product use of Buffer queue.
-- Rename stored mode queue → now on buffer_publish_operations.

-- Drop schedule check first — it still references mode = 'queue'.
alter table public.buffer_publish_operations
  drop constraint if exists buffer_publish_operations_schedule;

alter table public.buffer_publish_operations
  drop constraint if exists buffer_publish_operations_mode;

update public.buffer_publish_operations
set mode = 'now'
where mode = 'queue';

alter table public.buffer_publish_operations
  add constraint buffer_publish_operations_mode check (
    mode in ('now', 'schedule')
  );

alter table public.buffer_publish_operations
  add constraint buffer_publish_operations_schedule check (
    (mode = 'now' and scheduled_at is null)
    or (mode = 'schedule' and scheduled_at is not null)
  );
