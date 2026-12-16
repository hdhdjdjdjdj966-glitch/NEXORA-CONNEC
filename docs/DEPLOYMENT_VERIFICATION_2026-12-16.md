# Deployment Verification — 2026-12-16

Scope: deployment of the QA-branch Supabase Edge Functions and PKCE migration to project `eedjvenirllpcwaasbjn`, plus live HTTP checks.

## Applied

- Migration `20261215000100_add_oauth_pkce_verifier_columns` applied through the Supabase integration. Verified columns on `public.provider_oauth_states`: `pkce_verifier_ciphertext`, `pkce_verifier_iv`.
- `provider-oauth` deployed at v3 (`verify_jwt` disabled).
- `notification-dispatch` deployed at v2 (`verify_jwt` disabled).
- `monitor-integrations` deployed at v10 (`verify_jwt` disabled).
- Deployment source: `main` branch files under `supabase/functions/` (commit `bf84d25`), confirmed identical to local QA copies before deploy.

## Live checks

| Check | Result |
| --- | --- |
| `GET /functions/v1/provider-oauth` (no parameters) | 303 to `https://rhvx13.github.io/NEXORA-CONNECT/?connection=error&reason=invalid_callback#connections` |
| `OPTIONS /functions/v1/provider-oauth` | 200; `Access-Control-Allow-Origin: https://rhvx13.github.io` |
| `POST /functions/v1/provider-oauth` `{action:"status"}` with invalid bearer | 401 `Your session is invalid or expired. Sign in again.` |
| `GET /functions/v1/notification-dispatch` | 405 `Method not allowed.`; new CORS origin |
| `OPTIONS /functions/v1/notification-dispatch` | 200; new CORS origin |
| `GET /functions/v1/monitor-integrations` | 405 `Method not allowed.` |
| `POST /functions/v1/monitor-integrations` with fake bearer | 401 `Unauthorized.` |

## Not verified yet

- No provider secrets are set on the project (`SLACK_CLIENT_ID/SECRET`, `HUBSPOT_CLIENT_ID/SECRET`, `SALESFORCE_CLIENT_ID/SECRET`, `RESEND_API_KEY`, `NEXORA_FROM_EMAIL`, `NEXORA_OAUTH_ENCRYPTION_KEY`). Real Slack, HubSpot, Salesforce, and Resend flows have not been exercised.
- Supabase Auth Site URL / redirect allowlist to `https://rhvx13.github.io/NEXORA-CONNECT/`, email confirmation settings, and leaked-password protection are dashboard settings and were not changed here.
- Scheduled outbound endpoint checks remain paused (`monitor-integrations` returns 503 with `monitoring_paused: true` when authorized) until a DNS-pinned egress proxy is deployed.
- No real-account sign-in on a physical device was performed.
