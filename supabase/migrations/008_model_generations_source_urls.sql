-- Multiple identity source photos for Model Generation.
-- source_image_url stays as the primary (first) photo for library thumbs / fallback.

alter table public.model_generations
  add column if not exists source_image_urls text[];

update public.model_generations
set source_image_urls = array[source_image_url]
where source_image_urls is null
  and source_image_url is not null;
