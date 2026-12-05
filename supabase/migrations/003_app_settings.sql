-- Tuwaye AI — Admin-managed application settings
-- Adds safe runtime configuration for launch readiness and Flutterwave payments.

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}',
  description text,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_secrets (
  name text primary key,
  value text not null,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
alter table public.app_secrets enable row level security;

do $$ begin
  drop policy if exists "Admins read app settings" on public.app_settings;
  drop policy if exists "Admins manage app settings" on public.app_settings;
end $$;

create policy "Admins read app settings"
  on public.app_settings for select
  to authenticated
  using (public.is_admin());

create policy "Admins manage app settings"
  on public.app_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No direct app_secrets select/update policy on purpose. Admins write secrets through
-- the RPC below, and Edge Functions read them using the service-role client.

insert into public.app_settings (key, value, description)
values
  (
    'deployment',
    jsonb_build_object(
      'environment', 'staging',
      'appBaseUrl', '',
      'adminBaseUrl', '',
      'supportEmail', '',
      'maintenanceMode', false,
      'maintenanceMessage', ''
    ),
    'Launch and operations settings shared across admin tooling.'
  ),
  (
    'payments_flutterwave',
    jsonb_build_object(
      'enabled', false,
      'mode', 'test',
      'publicKey', '',
      'currency', 'UGX',
      'country', 'UG',
      'redirectUrl', 'tuwaye://payment/callback',
      'webhookUrl', '',
      'settlementAccount', '',
      'notes', ''
    ),
    'Non-secret Flutterwave payment configuration.'
  ),
  (
    'feature_flags',
    jsonb_build_object(
      'realtimeAsrEnabled', true,
      'paymentsEnabled', false,
      'newUserSignupEnabled', true
    ),
    'Operational feature flags for launch control.'
  )
on conflict (key) do nothing;

create or replace function public.set_app_secret(secret_name text, secret_value text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  if secret_name not in ('flutterwave_secret_key', 'flutterwave_webhook_secret') then
    raise exception 'unsupported secret name';
  end if;

  if nullif(trim(secret_value), '') is null then
    return;
  end if;

  insert into public.app_secrets (name, value, updated_by, updated_at)
  values (secret_name, secret_value, auth.uid(), now())
  on conflict (name) do update set
    value = excluded.value,
    updated_by = excluded.updated_by,
    updated_at = excluded.updated_at;
end;
$$;

create or replace function public.get_app_secret_status()
returns table(name text, configured boolean, updated_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  return query
  with expected(secret_name) as (
    values ('flutterwave_secret_key'), ('flutterwave_webhook_secret')
  )
  select
    expected.secret_name,
    app_secrets.name is not null as configured,
    app_secrets.updated_at
  from expected
  left join public.app_secrets on app_secrets.name = expected.secret_name;
end;
$$;

grant execute on function public.set_app_secret(text, text) to authenticated;
grant execute on function public.get_app_secret_status() to authenticated;
