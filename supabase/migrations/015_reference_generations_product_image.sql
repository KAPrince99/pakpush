-- Optional uploaded glasses packshot for reference try-on.

alter table public.reference_generations
  add column if not exists product_image_url text;
