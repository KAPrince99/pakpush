-- Phase 1 credit safety: available vs reserved, atomic wallet bootstrap/reset,
-- and reserve / settle / release RPCs.
--
-- Wallet.balance = available (spendable) credits.
-- Open reservations hold credits separately until settle or release.
--
-- Ledger balance reconciliation for available credits:
--   available ~= sum(delta) for reasons other than generation_spend
-- generation_spend attributes settled slots against a prior reservation_hold
-- without changing available again (available already dropped at reserve).

-- ---------------------------------------------------------------------------
-- Ledger: period_key + expanded reasons + uniqueness
-- ---------------------------------------------------------------------------

alter table public.user_credit_ledger
  add column if not exists period_key text;

alter table public.user_credit_ledger
  drop constraint if exists user_credit_ledger_reason_check;

alter table public.user_credit_ledger
  add constraint user_credit_ledger_reason_check
    check (
      reason in (
        'starter_grant',
        'monthly_reset',
        'reservation_hold',
        'reservation_release',
        'generation_spend'
      )
    );

-- One starter grant per user.
create unique index if not exists user_credit_ledger_starter_grant_uidx
  on public.user_credit_ledger (user_id)
  where reason = 'starter_grant';

-- One monthly reset ledger row per user per UTC month.
create unique index if not exists user_credit_ledger_monthly_reset_uidx
  on public.user_credit_ledger (user_id, period_key)
  where reason = 'monthly_reset' and period_key is not null;

-- ---------------------------------------------------------------------------
-- Reservations
-- ---------------------------------------------------------------------------

create table if not exists public.user_credit_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  generation_id uuid not null,
  tool text not null,
  amount_reserved integer not null,
  amount_settled integer not null default 0,
  status text not null default 'open',
  billing_plan text not null,
  period_key text not null,
  note text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_credit_reservations_tool_check
    check (tool in ('flat_lay', 'on_model', 'image_reference')),
  constraint user_credit_reservations_status_check
    check (status in ('open', 'settled', 'released', 'cancelled')),
  constraint user_credit_reservations_plan_check
    check (billing_plan in ('free', 'pro')),
  constraint user_credit_reservations_amounts_check
    check (
      amount_reserved >= 0
      and amount_settled >= 0
      and amount_settled <= amount_reserved
    )
);

create unique index if not exists user_credit_reservations_open_uidx
  on public.user_credit_reservations (generation_id, tool)
  where status = 'open';

create index if not exists user_credit_reservations_user_status_idx
  on public.user_credit_reservations (user_id, status);

create index if not exists user_credit_reservations_generation_idx
  on public.user_credit_reservations (generation_id);

alter table public.user_credit_reservations enable row level security;

drop policy if exists "user_credit_reservations_select_own"
  on public.user_credit_reservations;
create policy "user_credit_reservations_select_own"
  on public.user_credit_reservations for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );

-- ---------------------------------------------------------------------------
-- ensure_credit_wallet: create wallet + starter grant atomically
-- ---------------------------------------------------------------------------

create or replace function public.ensure_credit_wallet(
  p_user_id uuid,
  p_period_key text default to_char(timezone('utc', now()), 'YYYY-MM'),
  p_starter_amount integer default 20
)
returns table (
  balance integer,
  period_key text,
  created boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.user_credit_wallets%rowtype;
  did_create boolean := false;
begin
  if p_user_id is null then
    raise exception 'invalid_user' using errcode = 'P0001';
  end if;

  if p_period_key is null or length(trim(p_period_key)) = 0 then
    raise exception 'invalid_period_key' using errcode = 'P0001';
  end if;

  if p_starter_amount is null or p_starter_amount < 0 then
    raise exception 'invalid_starter_amount' using errcode = 'P0001';
  end if;

  select * into wallet
  from public.user_credit_wallets w
  where w.user_id = p_user_id
  for update;

  if not found then
    begin
      insert into public.user_credit_wallets (
        user_id,
        balance,
        period_key,
        created_at,
        updated_at
      )
      values (
        p_user_id,
        p_starter_amount,
        p_period_key,
        now(),
        now()
      )
      returning * into wallet;

      did_create := true;
    exception
      when unique_violation then
        select * into wallet
        from public.user_credit_wallets w
        where w.user_id = p_user_id
        for update;

        if not found then
          raise;
        end if;
    end;
  end if;

  if did_create then
    begin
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
        p_starter_amount,
        wallet.balance,
        'starter_grant',
        null,
        null,
        null,
        'Starter credits',
        p_period_key
      );
    exception
      when unique_violation then
        -- Starter already granted (race); keep existing wallet.
        null;
    end;
  end if;

  return query
  select wallet.balance, wallet.period_key, did_create;
end;
$$;

revoke all on function public.ensure_credit_wallet(uuid, text, integer) from public;
grant execute on function public.ensure_credit_wallet(uuid, text, integer) to service_role;

-- ---------------------------------------------------------------------------
-- ensure_credit_period: free-plan hard reset to monthly allotment
-- Open reservations are intentionally left untouched.
-- ---------------------------------------------------------------------------

create or replace function public.ensure_credit_period(
  p_user_id uuid,
  p_period_key text,
  p_monthly_amount integer default 20
)
returns table (
  balance integer,
  period_key text,
  reset_applied boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet public.user_credit_wallets%rowtype;
  user_plan text;
  did_reset boolean := false;
  delta integer;
begin
  if p_user_id is null then
    raise exception 'invalid_user' using errcode = 'P0001';
  end if;

  if p_period_key is null or length(trim(p_period_key)) = 0 then
    raise exception 'invalid_period_key' using errcode = 'P0001';
  end if;

  if p_monthly_amount is null or p_monthly_amount < 0 then
    raise exception 'invalid_monthly_amount' using errcode = 'P0001';
  end if;

  -- Ensure wallet exists first (no-op if present).
  perform public.ensure_credit_wallet(p_user_id, p_period_key, p_monthly_amount);

  select * into wallet
  from public.user_credit_wallets w
  where w.user_id = p_user_id
  for update;

  if not found then
    raise exception 'wallet_missing' using errcode = 'P0001';
  end if;

  select u.plan into user_plan
  from public.users u
  where u.id = p_user_id;

  if user_plan is null then
    user_plan := 'free';
  end if;

  if user_plan = 'free' and wallet.period_key is distinct from p_period_key then
    delta := p_monthly_amount - wallet.balance;

    update public.user_credit_wallets w
    set
      balance = p_monthly_amount,
      period_key = p_period_key,
      updated_at = now()
    where w.user_id = p_user_id
    returning * into wallet;

    did_reset := true;

    if delta <> 0 then
      begin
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
          delta,
          wallet.balance,
          'monthly_reset',
          null,
          null,
          null,
          'Monthly Free reset (' || p_period_key || ')',
          p_period_key
        );
      exception
        when unique_violation then
          -- Another request already wrote this month's reset row.
          null;
      end;
    end if;
  end if;

  return query
  select wallet.balance, wallet.period_key, did_reset;
end;
$$;

revoke all on function public.ensure_credit_period(uuid, text, integer) from public;
grant execute on function public.ensure_credit_period(uuid, text, integer) to service_role;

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

  if p_tool is null or p_tool not in ('flat_lay', 'on_model', 'image_reference') then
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

  if p_tool is null or p_tool not in ('flat_lay', 'on_model', 'image_reference') then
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

  if p_tool is null or p_tool not in ('flat_lay', 'on_model', 'image_reference') then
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
