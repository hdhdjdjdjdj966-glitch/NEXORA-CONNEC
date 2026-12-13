# NEXORA CONNECT

NEXORA CONNECT is an early-stage integration reliability workspace.

## Current implementation

- Responsive English-language dashboard.
- Supabase Auth sign-up, sign-in, session refresh, and sign-out.
- Authenticated users can create and delete their own integration records in the Supabase database.
- Users can manually add permission mappings to their saved integrations.
- The dashboard reads the signed-in user's integrations and recent events through the Supabase Data API.
- Integrations, Events, Permissions, and Audit Log sections load account-scoped records.
- Database triggers create audit records when an integration is created, updated, or deleted.
- RLS policies restrict workspace records to their authenticated owner.
- Demo mode remains available when signed out; demo content is not presented as real monitoring data.

## Current limitations

- No external provider APIs are connected.
- Automated health checks, latency measurements, alerts, and live monitoring are not implemented.
- Permission mappings can be stored and reviewed, but are not automatically discovered from provider APIs. They are entered manually.
- Audit records currently cover integration lifecycle changes only.
- Reliability metrics are not live monitoring measurements.
- Email confirmation behavior depends on Supabase Auth settings. Configure the GitHub Pages URL as the Supabase Site URL and add it to the allowed redirect URLs.
- Leaked-password protection is currently disabled in the Supabase Auth configuration.

## Security

- The frontend uses only the Supabase publishable key. Never add service-role keys, secret keys, provider API keys, or passwords to this repository.
- RLS is enabled on all five application tables. Anonymous table access is revoked.
- Authenticated access is limited by owner-scoped policies.
- Audit rows are written by a database trigger; ordinary authenticated clients have no direct insert permission on the audit table.
- Do not use real customer or business data until the full authentication, authorization, and provider-integration flows have been tested.

## Database migrations

Applied SQL migrations are tracked under `supabase/migrations/`. The current migration records integration lifecycle audit events and adds indexes for common workspace lookups.

## Hosting

Static site deployed with GitHub Pages through GitHub Actions.
