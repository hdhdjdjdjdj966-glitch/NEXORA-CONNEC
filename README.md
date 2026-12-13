# NEXORA CONNECT

NEXORA CONNECT is an early-stage integration reliability workspace.

## Current implementation

- Responsive English-language dashboard.
- Supabase Auth sign-up, sign-in, session refresh, and sign-out.
- Authenticated users can save integrations in the Supabase database.
- The dashboard loads the signed-in user's integrations and recent events using Row Level Security.
- Demo mode remains available when signed out.

## Current limitations

- No external provider APIs are connected.
- Automated health checks, latency measurements, alerts, and live monitoring are not implemented yet.
- Permission mapping and audit-log screens remain under development.
- Reliability metrics are not live monitoring measurements.
- Email confirmation behavior depends on Supabase Auth settings.

## Security

- The frontend uses only the Supabase publishable key. Never add service-role keys, secret keys, provider API keys, or passwords to this repository.
- RLS policies restrict access to authenticated owners.
- Do not use real customer or business data until the full security and authorization flows have been tested.

## Hosting

Static site deployed with GitHub Pages through GitHub Actions.
