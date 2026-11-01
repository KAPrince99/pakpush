-- Remember whether an On-Model job should keep a front photo only,
-- or also a full-body photo from behind.

do $$ begin
  create type public.on_model_output_choice as enum (
    'front',
    'front_and_back'
  );
exception
  when duplicate_object then null;
end $$;

alter table public.on_model_generations
  add column if not exists output_choice public.on_model_output_choice not null default 'front';

alter table public.on_model_generations
  add column if not exists output_back_url text;
