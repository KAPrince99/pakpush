-- Users synced from Clerk
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  clerk_id text not null unique,
  email text not null,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists users_clerk_id_idx on public.users (clerk_id);

-- Subscriptions (Stripe-ready foundation)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id) on delete cascade,
  status text not null default 'inactive'
    check (status in ('active', 'canceled', 'past_due', 'trialing', 'inactive')),
  plan_id text not null,
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);

alter table public.users enable row level security;
alter table public.subscriptions enable row level security;

-- RLS: users can read/update their own row (requires Clerk JWT with sub claim)
create policy "users_select_own"
  on public.users for select
  using (clerk_id = auth.jwt() ->> 'sub');

create policy "users_update_own"
  on public.users for update
  using (clerk_id = auth.jwt() ->> 'sub');

create policy "subscriptions_select_own"
  on public.subscriptions for select
  using (
    user_id in (
      select id from public.users where clerk_id = auth.jwt() ->> 'sub'
    )
  );
