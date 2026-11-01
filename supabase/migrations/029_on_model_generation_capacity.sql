-- One locked claim so two workers cannot both start image calls
-- once the in-flight cap is full.

create or replace function public.claim_on_model_generation(
  p_generation_id uuid,
  p_stale_before timestamptz,
  p_max_calls integer,
  p_max_per_user integer
)
returns setof public.on_model_generations
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.on_model_generations;
  older_active integer;
  in_flight integer;
  needed integer;
begin
  perform pg_advisory_xact_lock(hashtext('on_model_generation_calls')::bigint);

  select * into target
  from public.on_model_generations
  where id = p_generation_id;

  if not found then
    return;
  end if;

  if target.status not in ('pending', 'processing') then
    return;
  end if;

  if target.stage = 'generating' and target.updated_at >= p_stale_before then
    return;
  end if;

  select count(*) into older_active
  from public.on_model_generations
  where user_id = target.user_id
    and status = 'processing'
    and id <> target.id
    and created_at < target.created_at;

  if older_active >= p_max_per_user then
    raise exception 'on_model_user_busy' using errcode = 'P0001';
  end if;

  needed := (target.output_url is null)::int
    + (
      target.output_choice = 'front_and_back'
      and target.output_back_url is null
    )::int;

  select coalesce(sum(
    (output_url is null)::int
    + (
      output_choice = 'front_and_back'
      and output_back_url is null
    )::int
  ), 0) into in_flight
  from public.on_model_generations
  where status = 'processing'
    and stage = 'generating'
    and updated_at >= p_stale_before
    and id <> target.id;

  if in_flight + needed > p_max_calls then
    raise exception 'on_model_at_capacity' using errcode = 'P0001';
  end if;

  return query
  update public.on_model_generations
  set
    status = 'processing',
    stage = 'generating',
    error = null,
    error_code = null,
    completed_at = null,
    updated_at = now()
  where id = target.id
    and status in ('pending', 'processing')
    and (
      stage is distinct from 'generating'
      or updated_at < p_stale_before
    )
  returning *;
end;
$$;

revoke all on function public.claim_on_model_generation(uuid, timestamptz, integer, integer) from public;
revoke all on function public.claim_on_model_generation(uuid, timestamptz, integer, integer) from anon, authenticated;
grant execute on function public.claim_on_model_generation(uuid, timestamptz, integer, integer) to service_role;

create index if not exists on_model_generations_generating_idx
  on public.on_model_generations (updated_at)
  where status = 'processing' and stage = 'generating';
