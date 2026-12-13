-- NEXORA CONNECT: audit integration lifecycle changes and index workspace lookups.
-- This migration was applied to Supabase project eedjvenirllpcwaasbjn.

create or replace function public.write_integration_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner_id uuid;
  v_resource_id uuid;
  v_action text;
  v_details jsonb;
begin
  if tg_op = 'DELETE' then
    v_owner_id := old.owner_id;
    v_resource_id := old.id;
    v_action := 'integration.deleted';
    v_details := jsonb_build_object('name', old.name, 'provider', old.provider, 'environment', old.environment);
  elsif tg_op = 'UPDATE' then
    v_owner_id := new.owner_id;
    v_resource_id := new.id;
    v_action := 'integration.updated';
    v_details := jsonb_build_object('name', new.name, 'provider', new.provider, 'environment', new.environment, 'status', new.status);
  else
    v_owner_id := new.owner_id;
    v_resource_id := new.id;
    v_action := 'integration.created';
    v_details := jsonb_build_object('name', new.name, 'provider', new.provider, 'environment', new.environment, 'status', new.status);
  end if;

  insert into public.audit_logs (owner_id, actor_id, action, resource_type, resource_id, details)
  values (v_owner_id, auth.uid(), v_action, 'integration', v_resource_id, v_details);

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

revoke all on function public.write_integration_audit_log() from public, anon, authenticated;

drop trigger if exists integrations_audit_after_insert on public.integrations;
drop trigger if exists integrations_audit_after_update on public.integrations;
drop trigger if exists integrations_audit_after_delete on public.integrations;

create trigger integrations_audit_after_insert after insert on public.integrations
for each row execute function public.write_integration_audit_log();
create trigger integrations_audit_after_update after update on public.integrations
for each row execute function public.write_integration_audit_log();
create trigger integrations_audit_after_delete after delete on public.integrations
for each row execute function public.write_integration_audit_log();

create index if not exists integrations_owner_created_idx on public.integrations (owner_id, created_at desc);
create index if not exists integration_checks_integration_checked_idx on public.integration_checks (integration_id, checked_at desc);
create index if not exists integration_events_integration_created_idx on public.integration_events (integration_id, created_at desc);
create index if not exists permission_mappings_integration_created_idx on public.permission_mappings (integration_id, created_at desc);
create index if not exists audit_logs_owner_created_idx on public.audit_logs (owner_id, created_at desc);
