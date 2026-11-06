-- Fix schedule check after queue → now rename.
-- Needed when 041 was applied before it also updated this constraint.

alter table public.buffer_publish_operations
  drop constraint if exists buffer_publish_operations_schedule;

alter table public.buffer_publish_operations
  add constraint buffer_publish_operations_schedule check (
    (mode = 'now' and scheduled_at is null)
    or (mode = 'schedule' and scheduled_at is not null)
  );
