-- Virtual Try-On: glasses (preset or upload) on a model, optional top.
-- The job row is created pending/preparing before assets are attached.
-- Also registers virtual_try_on as a project tool, credit tool, and tour key.

alter type public.project_tool add value if not exists 'virtual_try_on';

do $$ begin
  create type public.virtual_try_on_generation_stage as enum (
    'preparing',
    'generating',
    'saving'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.virtual_try_on_generation_error_code as enum (
    'validation',
    'upload',
    'prompt',
    'provider',
    'save',
    'network'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.virtual_try_on_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  project_id uuid references public.projects (id),
  status public.generation_status not null default 'pending',
  stage public.virtual_try_on_generation_stage not null default 'preparing',
  model_source public.model_source,
  model_ref text,
  model_image_url text,
  product_source text,
  product_ref text,
  product_image_url text,
  clothing_image_url text,
  output_url text,
  error text,
  error_code public.virtual_try_on_generation_error_code,
  generation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint virtual_try_on_generations_model_consistent check (
    (
      model_source is null
      and model_ref is null
      and model_image_url is null
    )
    or (
      model_source is not null
      and model_ref is not null
      and model_image_url is not null
    )
  ),
  constraint virtual_try_on_generations_product_source_check check (
    product_source is null or product_source in ('preset', 'upload')
  ),
  constraint virtual_try_on_generations_product_consistent check (
    (
      product_source is null
      and product_ref is null
      and product_image_url is null
    )
    or (
      product_source is not null
      and product_ref is not null
      and product_image_url is not null
    )
  )
);

comment on column public.virtual_try_on_generations.product_ref is
  'GLASSES_CATALOG id for presets; ''custom'' for uploaded glasses.';
comment on column public.virtual_try_on_generations.generation_note is
  'Optional user direction applied at generate time.';

create index if not exists virtual_try_on_generations_user_id_created_at_idx
  on public.virtual_try_on_generations (user_id, created_at desc);

create index if not exists virtual_try_on_generations_status_idx
  on public.virtual_try_on_generations (status)
  where status in ('pending', 'processing');

create index if not exists virtual_try_on_generations_project_id_idx
  on public.virtual_try_on_generations (project_id);

alter table public.virtual_try_on_generations enable row level security;

drop policy if exists "virtual_try_on_generations_select_own"
  on public.virtual_try_on_generations;
create policy "virtual_try_on_generations_select_own"
  on public.virtual_try_on_generations for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

drop policy if exists "virtual_try_on_generations_insert_own"
  on public.virtual_try_on_generations;
create policy "virtual_try_on_generations_insert_own"
  on public.virtual_try_on_generations for insert
  with check (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

-- ---------------------------------------------------------------------------
-- Studio onboarding: allow the Virtual Try-On tour key.
-- ---------------------------------------------------------------------------

alter table public.studio_onboarding
  drop constraint if exists studio_onboarding_studio_key_check;

alter table public.studio_onboarding
  add constraint studio_onboarding_studio_key_check
    check (
      studio_key in (
        'flat_lay',
        'on_model',
        'image_reference',
        'virtual_try_on',
        'buffer_post'
      )
    );

-- ---------------------------------------------------------------------------
-- Credits: allow virtual_try_on as a billable tool (2 credits per output in app).
-- Extends ledger / reservation / outbox checks and RPC tool guards.
-- ---------------------------------------------------------------------------

alter table public.user_credit_ledger
  drop constraint if exists user_credit_ledger_tool_check;

alter table public.user_credit_ledger
  add constraint user_credit_ledger_tool_check
    check (
      tool is null
      or tool in ('flat_lay', 'on_model', 'image_reference', 'ai_caption', 'virtual_try_on')
    );

alter table public.user_credit_reservations
  drop constraint if exists user_credit_reservations_tool_check;

alter table public.user_credit_reservations
  add constraint user_credit_reservations_tool_check
    check (tool in ('flat_lay', 'on_model', 'image_reference', 'ai_caption', 'virtual_try_on'));

alter table public.user_credit_charge_outbox
  drop constraint if exists user_credit_charge_outbox_tool_check;

alter table public.user_credit_charge_outbox
  add constraint user_credit_charge_outbox_tool_check
    check (tool in ('flat_lay', 'on_model', 'image_reference', 'ai_caption', 'virtual_try_on'));

-- ---------------------------------------------------------------------------
-- reserve_user_credits
-- ---------------------------------------------------------------------------

create or replace function public.reserve_user_credits(
  p_user_id uuid,
  p_amount integer,
  p_tool text,
  p_generation_id uuid,
  p_billing_plan text,
  p_period_key text,
  p_note text default null
)
returns table (
  reservation_id uuid,
  available_balance integer,
  amount_reserved integer,
  already_reserved boolean,
  billing_plan text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.user_credit_wallets%rowtype;
  existing public.user_credit_reservations%rowtype;
  reserved_amount integer;
  new_balance integer;
  inserted_id uuid;
  plan text;
begin
  if p_user_id is null or p_generation_id is null then
    raise exception 'invalid_reserve_target' using errcode = 'P0001';
  end if;

  if p_tool is null or p_tool not in ('flat_lay', 'on_model', 'image_reference', 'ai_caption', 'virtual_try_on') then
    raise exception 'invalid_tool' using errcode = 'P0001';
  end if;

  if p_billing_plan is null or p_billing_plan not in ('free', 'pro') then
    raise exception 'invalid_billing_plan' using errcode = 'P0001';
  end if;

  if p_period_key is null or length(trim(p_period_key)) = 0 then
    raise exception 'invalid_period_key' using errcode = 'P0001';
  end if;

  if p_amount is null or p_amount < 0 then
    raise exception 'invalid_reserve_amount' using errcode = 'P0001';
  end if;

  plan := p_billing_plan;
  reserved_amount := case when plan = 'pro' then 0 else p_amount end;

  -- Keep wallet period current before locking for reserve.
  perform public.ensure_credit_period(p_user_id, p_period_key, 20);

  select * into wallet
  from public.user_credit_wallets w
  where w.user_id = p_user_id
  for update;

  if not found then
    raise exception 'wallet_missing' using errcode = 'P0001';
  end if;

  select * into existing
  from public.user_credit_reservations r
  where r.generation_id = p_generation_id
    and r.tool = p_tool
    and r.status = 'open'
  limit 1;

  if found then
    return query
    select
      existing.id,
      wallet.balance,
      existing.amount_reserved,
      true,
      existing.billing_plan;
    return;
  end if;

  if plan = 'free' and reserved_amount > 0 and wallet.balance < reserved_amount then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  -- Insert reservation before debit so a unique conflict cannot double-hold.
  begin
    insert into public.user_credit_reservations (
      user_id,
      generation_id,
      tool,
      amount_reserved,
      amount_settled,
      status,
      billing_plan,
      period_key,
      note,
      created_at,
      updated_at
    )
    values (
      p_user_id,
      p_generation_id,
      p_tool,
      reserved_amount,
      0,
      'open',
      plan,
      p_period_key,
      p_note,
      now(),
      now()
    )
    returning id into inserted_id;
  exception
    when unique_violation then
      select * into existing
      from public.user_credit_reservations r
      where r.generation_id = p_generation_id
        and r.tool = p_tool
        and r.status = 'open'
      limit 1;

      if existing.id is null then
        raise;
      end if;

      return query
      select
        existing.id,
        wallet.balance,
        existing.amount_reserved,
        true,
        existing.billing_plan;
      return;
  end;

  if plan = 'free' and reserved_amount > 0 then
    new_balance := wallet.balance - reserved_amount;

    update public.user_credit_wallets w
    set balance = new_balance, updated_at = now()
    where w.user_id = p_user_id
    returning * into wallet;

    insert into public.user_credit_ledger (
      user_id,
      delta,
      balance_after,
      reason,
      tool,
      generation_id,
      image_slot,
      note,
      period_key
    )
    values (
      p_user_id,
      -reserved_amount,
      wallet.balance,
      'reservation_hold',
      p_tool,
      p_generation_id,
      null,
      coalesce(p_note, 'Credit reservation'),
      p_period_key
    );
  end if;

  return query
  select
    inserted_id,
    wallet.balance,
    reserved_amount,
    false,
    plan;
end;
$$;

revoke all on function public.reserve_user_credits(uuid, integer, text, uuid, text, text, text) from public;
grant execute on function public.reserve_user_credits(uuid, integer, text, uuid, text, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- settle_reservation_slot: convert reserved credits into generation_spend
-- Idempotent on (generation_id, tool, image_slot).
-- ---------------------------------------------------------------------------

create or replace function public.settle_reservation_slot(
  p_user_id uuid,
  p_generation_id uuid,
  p_tool text,
  p_image_slot text,
  p_slot_amount integer,
  p_note text default null
)
returns table (
  reservation_id uuid,
  available_balance integer,
  amount_settled integer,
  amount_reserved integer,
  ledger_id uuid,
  already_settled boolean,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.user_credit_wallets%rowtype;
  reservation public.user_credit_reservations%rowtype;
  existing_spend_id uuid;
  inserted_spend_id uuid;
  next_settled integer;
  next_status text;
begin
  if p_user_id is null or p_generation_id is null then
    raise exception 'invalid_settle_target' using errcode = 'P0001';
  end if;

  if p_tool is null or p_tool not in ('flat_lay', 'on_model', 'image_reference', 'ai_caption', 'virtual_try_on') then
    raise exception 'invalid_tool' using errcode = 'P0001';
  end if;

  if p_image_slot is null or p_image_slot not in ('output', 'front', 'back') then
    raise exception 'invalid_image_slot' using errcode = 'P0001';
  end if;

  if p_slot_amount is null or p_slot_amount <= 0 then
    raise exception 'invalid_slot_amount' using errcode = 'P0001';
  end if;

  select id into existing_spend_id
  from public.user_credit_ledger l
  where l.generation_id = p_generation_id
    and l.tool = p_tool
    and l.image_slot = p_image_slot
    and l.reason = 'generation_spend'
  limit 1;

  select * into reservation
  from public.user_credit_reservations r
  where r.user_id = p_user_id
    and r.generation_id = p_generation_id
    and r.tool = p_tool
  order by
    case r.status
      when 'open' then 0
      when 'settled' then 1
      else 2
    end,
    r.created_at desc
  limit 1
  for update;

  select * into wallet
  from public.user_credit_wallets w
  where w.user_id = p_user_id
  for update;

  if wallet.user_id is null then
    raise exception 'wallet_missing' using errcode = 'P0001';
  end if;

  if existing_spend_id is not null then
    return query
    select
      reservation.id,
      wallet.balance,
      coalesce(reservation.amount_settled, 0),
      coalesce(reservation.amount_reserved, 0),
      existing_spend_id,
      true,
      coalesce(reservation.status, 'settled');
    return;
  end if;

  -- Pro snapshot: no spend ledger; treat as settled bookkeeping only.
  if reservation.id is not null and reservation.billing_plan = 'pro' then
    next_settled := reservation.amount_settled;
    next_status := reservation.status;

    if reservation.status = 'open' then
      next_status := 'settled';
      update public.user_credit_reservations r
      set
        status = next_status,
        updated_at = now()
      where r.id = reservation.id;
    end if;

    return query
    select
      reservation.id,
      wallet.balance,
      next_settled,
      reservation.amount_reserved,
      null::uuid,
      false,
      next_status;
    return;
  end if;

  if reservation.id is null or reservation.status <> 'open' then
    raise exception 'reservation_missing' using errcode = 'P0001';
  end if;

  if reservation.user_id <> p_user_id then
    raise exception 'reservation_forbidden' using errcode = 'P0001';
  end if;

  next_settled := reservation.amount_settled + p_slot_amount;

  if next_settled > reservation.amount_reserved then
    raise exception 'reservation_over_settle' using errcode = 'P0001';
  end if;

  insert into public.user_credit_ledger (
    user_id,
    delta,
    balance_after,
    reason,
    tool,
    generation_id,
    image_slot,
    note,
    period_key
  )
  values (
    p_user_id,
    -p_slot_amount,
    wallet.balance,
    'generation_spend',
    p_tool,
    p_generation_id,
    p_image_slot,
    coalesce(p_note, 'Settled generation slot'),
    reservation.period_key
  )
  returning id into inserted_spend_id;

  next_status := case
    when next_settled >= reservation.amount_reserved then 'settled'
    else 'open'
  end;

  update public.user_credit_reservations r
  set
    amount_settled = next_settled,
    status = next_status,
    updated_at = now()
  where r.id = reservation.id;

  return query
  select
    reservation.id,
    wallet.balance,
    next_settled,
    reservation.amount_reserved,
    inserted_spend_id,
    false,
    next_status;
exception
  when unique_violation then
    select id into existing_spend_id
    from public.user_credit_ledger l
    where l.generation_id = p_generation_id
      and l.tool = p_tool
      and l.image_slot = p_image_slot
      and l.reason = 'generation_spend'
    limit 1;

    select * into reservation
    from public.user_credit_reservations r
    where r.user_id = p_user_id
      and r.generation_id = p_generation_id
      and r.tool = p_tool
    order by r.created_at desc
    limit 1;

    select w.balance into wallet.balance
    from public.user_credit_wallets w
    where w.user_id = p_user_id;

    return query
    select
      reservation.id,
      coalesce(wallet.balance, 0),
      coalesce(reservation.amount_settled, 0),
      coalesce(reservation.amount_reserved, 0),
      existing_spend_id,
      true,
      coalesce(reservation.status, 'settled');
end;
$$;

revoke all on function public.settle_reservation_slot(uuid, uuid, text, text, integer, text) from public;
grant execute on function public.settle_reservation_slot(uuid, uuid, text, text, integer, text) to service_role;

-- ---------------------------------------------------------------------------
-- release_reservation: return unused reserved credits to available
-- ---------------------------------------------------------------------------

create or replace function public.release_reservation(
  p_user_id uuid,
  p_generation_id uuid,
  p_tool text,
  p_note text default null
)
returns table (
  reservation_id uuid,
  available_balance integer,
  amount_released integer,
  already_released boolean,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.user_credit_wallets%rowtype;
  reservation public.user_credit_reservations%rowtype;
  remainder integer;
  new_balance integer;
begin
  if p_user_id is null or p_generation_id is null then
    raise exception 'invalid_release_target' using errcode = 'P0001';
  end if;

  if p_tool is null or p_tool not in ('flat_lay', 'on_model', 'image_reference', 'ai_caption', 'virtual_try_on') then
    raise exception 'invalid_tool' using errcode = 'P0001';
  end if;

  select * into reservation
  from public.user_credit_reservations r
  where r.user_id = p_user_id
    and r.generation_id = p_generation_id
    and r.tool = p_tool
  order by
    case r.status
      when 'open' then 0
      when 'released' then 1
      when 'settled' then 2
      else 3
    end,
    r.created_at desc
  limit 1
  for update;

  select * into wallet
  from public.user_credit_wallets w
  where w.user_id = p_user_id
  for update;

  if wallet.user_id is null then
    raise exception 'wallet_missing' using errcode = 'P0001';
  end if;

  if reservation.id is null then
    return query
    select null::uuid, wallet.balance, 0, true, 'released'::text;
    return;
  end if;

  if reservation.user_id <> p_user_id then
    raise exception 'reservation_forbidden' using errcode = 'P0001';
  end if;

  if reservation.status in ('released', 'cancelled') then
    return query
    select reservation.id, wallet.balance, 0, true, reservation.status;
    return;
  end if;

  if reservation.status = 'settled' then
    return query
    select reservation.id, wallet.balance, 0, true, reservation.status;
    return;
  end if;

  remainder := reservation.amount_reserved - reservation.amount_settled;

  if reservation.billing_plan = 'free' and remainder > 0 then
    new_balance := wallet.balance + remainder;

    update public.user_credit_wallets w
    set balance = new_balance, updated_at = now()
    where w.user_id = p_user_id
    returning * into wallet;

    insert into public.user_credit_ledger (
      user_id,
      delta,
      balance_after,
      reason,
      tool,
      generation_id,
      image_slot,
      note,
      period_key
    )
    values (
      p_user_id,
      remainder,
      wallet.balance,
      'reservation_release',
      p_tool,
      p_generation_id,
      null,
      coalesce(p_note, 'Released unused reservation'),
      reservation.period_key
    );
  end if;

  update public.user_credit_reservations r
  set
    status = 'released',
    updated_at = now()
  where r.id = reservation.id;

  return query
  select
    reservation.id,
    wallet.balance,
    remainder,
    false,
    'released'::text;
end;
$$;

revoke all on function public.release_reservation(uuid, uuid, text, text) from public;
grant execute on function public.release_reservation(uuid, uuid, text, text) to service_role;
