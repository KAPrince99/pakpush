-- Rename Image Reference storage from outfit_* to image_reference_*.
-- Existing rows keep their ids and data.

do $$
begin
  if exists (
    select 1
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    where t.typname = 'project_tool'
      and e.enumlabel = 'outfit'
  ) then
    alter type public.project_tool rename value 'outfit' to 'image_reference';
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_type
    where typname = 'outfit_generation_stage'
  ) then
    alter type public.outfit_generation_stage
      rename to image_reference_generation_stage;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_type
    where typname = 'outfit_generation_error_code'
  ) then
    alter type public.outfit_generation_error_code
      rename to image_reference_generation_error_code;
  end if;
end $$;

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'outfit_reference_generations'
  ) then
    alter table public.outfit_reference_generations
      rename to image_reference_generations;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_class
    where relname = 'outfit_reference_generations_user_id_created_at_idx'
  ) then
    alter index public.outfit_reference_generations_user_id_created_at_idx
      rename to image_reference_generations_user_id_created_at_idx;
  end if;

  if exists (
    select 1 from pg_class
    where relname = 'outfit_reference_generations_status_idx'
  ) then
    alter index public.outfit_reference_generations_status_idx
      rename to image_reference_generations_status_idx;
  end if;

  if exists (
    select 1 from pg_class
    where relname = 'outfit_reference_generations_project_id_idx'
  ) then
    alter index public.outfit_reference_generations_project_id_idx
      rename to image_reference_generations_project_id_idx;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'outfit_reference_generations_model_consistent'
  ) then
    alter table public.image_reference_generations
      rename constraint outfit_reference_generations_model_consistent
      to image_reference_generations_model_consistent;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'outfit_reference_generations_top_back_requires_front'
  ) then
    alter table public.image_reference_generations
      rename constraint outfit_reference_generations_top_back_requires_front
      to image_reference_generations_top_back_requires_front;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'outfit_reference_generations_bottom_back_requires_front'
  ) then
    alter table public.image_reference_generations
      rename constraint outfit_reference_generations_bottom_back_requires_front
      to image_reference_generations_bottom_back_requires_front;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'outfit_reference_generations_user_id_fkey'
  ) then
    alter table public.image_reference_generations
      rename constraint outfit_reference_generations_user_id_fkey
      to image_reference_generations_user_id_fkey;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'outfit_reference_generations_project_id_fkey'
  ) then
    alter table public.image_reference_generations
      rename constraint outfit_reference_generations_project_id_fkey
      to image_reference_generations_project_id_fkey;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'image_reference_generations'
      and policyname = 'outfit_reference_generations_select_own'
  ) then
    alter policy outfit_reference_generations_select_own
      on public.image_reference_generations
      rename to image_reference_generations_select_own;
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'image_reference_generations'
      and policyname = 'outfit_reference_generations_insert_own'
  ) then
    alter policy outfit_reference_generations_insert_own
      on public.image_reference_generations
      rename to image_reference_generations_insert_own;
  end if;
end $$;
