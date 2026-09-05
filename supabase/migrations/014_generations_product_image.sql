-- Optional uploaded glasses packshot for studio virtual try-on.

alter table public.generations
  add column if not exists product_image_url text;
