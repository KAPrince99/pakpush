-- Flat Lay multi-product: ordered product fronts, output mode, batch linkage.
-- Single-product jobs keep working; multi UI/services land in later work.

do $$ begin
  create type public.flat_lay_output_mode as enum (
    'single',
    'separate',
    'combined'
  );
exception
  when duplicate_object then null;
end $$;

alter table public.flat_lay_generations
  add column if not exists output_mode public.flat_lay_output_mode not null default 'single',
  add column if not exists product_image_urls text[],
  add column if not exists batch_id uuid;

comment on column public.flat_lay_generations.output_mode is
  'single packshot, separate packshots per product, or one combined composition.';

comment on column public.flat_lay_generations.product_image_urls is
  'Ordered product front URLs (1–4). Single jobs mirror top_front_url.';

comment on column public.flat_lay_generations.batch_id is
  'Shared id for Separate sibling jobs; null for single/combined.';

alter table public.flat_lay_generations
  drop constraint if exists flat_lay_generations_product_image_urls_length;

alter table public.flat_lay_generations
  add constraint flat_lay_generations_product_image_urls_length check (
    product_image_urls is null
    or (
      cardinality(product_image_urls) >= 1
      and cardinality(product_image_urls) <= 4
    )
  );

create index if not exists flat_lay_generations_batch_id_idx
  on public.flat_lay_generations (batch_id)
  where batch_id is not null;

-- Backfill existing rows that already have a product front.
update public.flat_lay_generations
set product_image_urls = array[top_front_url]
where top_front_url is not null
  and product_image_urls is null;
