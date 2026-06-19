-- Tuwaye AI — Payments and Subscriptions Schema
-- Run this migration to add tables, indices, RLS policies, and helpers for payment monetization.
-- Safe to re-run: uses IF NOT EXISTS and ADD COLUMN IF NOT EXISTS throughout.

-- 1. Subscription plans (catalog)
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  price_cents int not null check (price_cents >= 0),
  currency text not null default 'UGX' check (currency in ('UGX', 'USD')),
  interval text not null check (interval in ('month', 'year')),
  trial_days int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. One row per user (current subscription)
--    Create fresh if it doesn't exist, otherwise patch in any missing columns.
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid references public.plans (id),
  status text not null default 'trialing'
    check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  provider text not null default 'flutterwave',
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean default false,
  trial_ends_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id)
);

-- Patch columns that may be missing if the table was created by an earlier schema
alter table public.subscriptions
  add column if not exists plan_id uuid references public.plans (id);

alter table public.subscriptions
  add column if not exists status text not null default 'trialing';

-- Add the status check constraint only if it doesn't exist
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'subscriptions_status_check'
      and conrelid = 'public.subscriptions'::regclass
  ) then
    alter table public.subscriptions
      add constraint subscriptions_status_check
      check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired'));
  end if;
end$$;

alter table public.subscriptions
  add column if not exists provider text not null default 'flutterwave';

alter table public.subscriptions
  add column if not exists provider_subscription_id text;

alter table public.subscriptions
  add column if not exists current_period_start timestamptz;

alter table public.subscriptions
  add column if not exists current_period_end timestamptz;

alter table public.subscriptions
  add column if not exists cancel_at_period_end boolean default false;

alter table public.subscriptions
  add column if not exists trial_ends_at timestamptz;

alter table public.subscriptions
  add column if not exists created_at timestamptz default now();

alter table public.subscriptions
  add column if not exists updated_at timestamptz default now();

create index if not exists subscriptions_status_idx on public.subscriptions (status);
create index if not exists subscriptions_period_end_idx on public.subscriptions (current_period_end);

-- 3. Payment attempts / charges
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  plan_id uuid references public.plans (id),
  amount_cents int not null,
  currency text not null default 'UGX',
  status text not null
    check (status in ('pending', 'success', 'failed', 'refunded')),
  provider text not null,
  provider_payment_id text,
  provider_reference text,
  failure_reason text,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

create index if not exists payments_user_created_idx on public.payments (user_id, created_at desc);
create index if not exists payments_status_idx on public.payments (status);
create unique index if not exists payments_provider_payment_id_unique
  on public.payments (provider_payment_id)
  where provider_payment_id is not null;
create unique index if not exists payments_provider_reference_unique
  on public.payments (provider_reference)
  where provider_reference is not null;

-- 4. Manual support override (comp trial extension)
create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  granted_by uuid references auth.users (id),
  reason text,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- Seed the public plan catalog used by the mobile paywall.
insert into public.plans (slug, name, description, price_cents, currency, interval, trial_days, is_active)
values
  (
    'individual',
    'Individual',
    'For a single user - unlimited practice sessions and detailed feedback.',
    1000000,
    'UGX',
    'month',
    7,
    true
  ),
  (
    'organisation',
    'Organisation',
    'For clinics and schools managing multiple patients under one account.',
    50000000,
    'UGX',
    'month',
    7,
    true
  )
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  currency = excluded.currency,
  interval = excluded.interval,
  trial_days = excluded.trial_days,
  is_active = excluded.is_active,
  updated_at = now();

-- 5. Enable Row Level Security (RLS)
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.access_grants enable row level security;

-- 6. User RLS Policies (drop first to allow idempotent re-runs)
do $$ begin
  drop policy if exists "Users read own subscription" on public.subscriptions;
  drop policy if exists "Users read own payments" on public.payments;
  drop policy if exists "Users read active plans" on public.plans;
  drop policy if exists "Users read own access grants" on public.access_grants;
end $$;

create policy "Users read own subscription"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users read own payments"
  on public.payments for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users read active plans"
  on public.plans for select
  to authenticated
  using (is_active = true);

create policy "Users read own access grants"
  on public.access_grants for select to authenticated
  using (auth.uid() = user_id);

-- 7. Admin RLS Policies
do $$ begin
  drop policy if exists "Admins read all plans" on public.plans;
  drop policy if exists "Admins manage plans" on public.plans;
  drop policy if exists "Admins read all subscriptions" on public.subscriptions;
  drop policy if exists "Admins update subscriptions" on public.subscriptions;
  drop policy if exists "Admins read all payments" on public.payments;
  drop policy if exists "Admins manage access grants" on public.access_grants;
end $$;

create policy "Admins read all plans"
  on public.plans for select to authenticated using (public.is_admin());

create policy "Admins manage plans"
  on public.plans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins read all subscriptions"
  on public.subscriptions for select to authenticated using (public.is_admin());

create policy "Admins update subscriptions"
  on public.subscriptions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins read all payments"
  on public.payments for select to authenticated using (public.is_admin());

create policy "Admins manage access grants"
  on public.access_grants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 8. Helper for mobile gating (user access check RPC)
create or replace function public.user_has_access(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.access_grants g
    where g.user_id = check_user_id and g.expires_at > now()
  )
  or exists (
    select 1 from public.subscriptions s
    where s.user_id = check_user_id
      and s.status in ('trialing', 'active')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;
