create table if not exists public.provider_connections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('slack','hubspot','salesforce')),
  provider_account_id text,
  display_name text,
  scopes text[] not null default '{}',
  status text not null default 'connected' check (status in ('connected','expired','revoked','error')),
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, provider)
);
alter table public.provider_connections enable row level security;
revoke all on public.provider_connections from anon, authenticated;
grant select on public.provider_connections to authenticated;
grant all on public.provider_connections to service_role;
create policy provider_connections_owner_read on public.provider_connections
  for select to authenticated using ((select auth.uid()) = owner_id);

create table if not exists public.provider_oauth_states (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('slack','hubspot','salesforce')),
  state_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table public.provider_oauth_states enable row level security;
revoke all on public.provider_oauth_states from anon, authenticated;
grant all on public.provider_oauth_states to service_role;

create table if not exists public.provider_credentials (
  connection_id uuid primary key references public.provider_connections(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  access_token_ciphertext text not null,
  access_token_iv text not null,
  refresh_token_ciphertext text,
  refresh_token_iv text,
  token_expires_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.provider_credentials enable row level security;
revoke all on public.provider_credentials from anon, authenticated;
grant all on public.provider_credentials to service_role;

create table if not exists public.notification_preferences (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  email_enabled boolean not null default false,
  email_address text,
  slack_enabled boolean not null default false,
  slack_channel_id text,
  critical_only boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint notification_email_length check (email_address is null or char_length(email_address) <= 254),
  constraint notification_slack_channel_length check (slack_channel_id is null or char_length(slack_channel_id) <= 80)
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
grant all on public.notification_preferences to service_role;
create policy notification_preferences_owner_manage on public.notification_preferences
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  alert_id uuid references public.integration_alerts(id) on delete set null,
  channel text not null check (channel in ('email','slack')),
  event_type text not null check (event_type in ('opened','resolved','test')),
  status text not null check (status in ('sent','failed','skipped')),
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notification_delivery_error_length check (last_error is null or char_length(last_error) <= 1000)
);
alter table public.notification_deliveries enable row level security;
revoke all on public.notification_deliveries from anon, authenticated;
grant select on public.notification_deliveries to authenticated;
grant all on public.notification_deliveries to service_role;
create policy notification_deliveries_owner_read on public.notification_deliveries
  for select to authenticated using ((select auth.uid()) = owner_id);

create index if not exists provider_connections_owner_idx on public.provider_connections(owner_id, provider);
create index if not exists notification_deliveries_owner_created_idx on public.notification_deliveries(owner_id, created_at desc);
create index if not exists notification_deliveries_alert_idx on public.notification_deliveries(alert_id, channel, event_type);
