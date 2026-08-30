-- Optional uploaded top for studio virtual try-on.

alter table public.generations
  add column if not exists clothing_image_url text;
