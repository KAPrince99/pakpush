-- Pending charge outbox: successful outputs whose settle failed and must be retried.

create table if not exists public.user_credit_charge_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  generation_id uuid not null,
  tool text not null,
  image_slot text not null,
  amount integer not null,
  error text null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_credit_charge_outbox_tool_check
    check (tool in ('flat_lay', 'on_model', 'image_reference')),
  constraint user_credit_charge_outbox_slot_check
    check (image_slot in ('output', 'front', 'back')),
  constraint user_credit_charge_outbox_status_check
    check (status in ('pending', 'charged', 'cancelled')),
  constraint user_credit_charge_outbox_amount_check
    check (amount > 0)
);

create unique index if not exists user_credit_charge_outbox_slot_uidx
  on public.user_credit_charge_outbox (generation_id, tool, image_slot);

create index if not exists user_credit_charge_outbox_pending_idx
  on public.user_credit_charge_outbox (status, created_at)
  where status = 'pending';

alter table public.user_credit_charge_outbox enable row level security;

drop policy if exists "user_credit_charge_outbox_select_own"
  on public.user_credit_charge_outbox;
create policy "user_credit_charge_outbox_select_own"
  on public.user_credit_charge_outbox for select
  using (
    user_id in (
      select id from public.users
      where clerk_id = auth.jwt() ->> 'sub'
    )
  );
