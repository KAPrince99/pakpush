-- Instagram post vs story format for Buffer publish operations.

alter table public.buffer_publish_operations
  add column if not exists format text not null default 'post';

alter table public.buffer_publish_operations
  drop constraint if exists buffer_publish_operations_format;

alter table public.buffer_publish_operations
  add constraint buffer_publish_operations_format check (
    format in ('post', 'story')
  );
