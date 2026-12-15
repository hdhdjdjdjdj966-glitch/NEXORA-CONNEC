# NEXORA CONNECT — Security Audit

**Audit date:** 2026-12-15
**Scope:** Read-only review of the connected Supabase project and the QA branch
**Release status:** Not approved for production

## Verified database controls

A read-only audit of the live database confirmed:

- Row Level Security is enabled on all 11 tables in the exposed `public` schema.
- `provider_credentials` and `provider_oauth_states` have no direct table privileges for either `anon` or `authenticated`. They are intentionally server-only; the absence of RLS policies on these two tables is not a request to open client access.
- The public `SECURITY DEFINER` functions found were `verify_nexora_monitor_token` and `write_integration_audit_log`. Neither is executable by `anon` or `authenticated`; both pin `search_path` to an empty value.
- The integration audit trigger is attached to INSERT, UPDATE, and DELETE on `public.integrations`.
- Existing owner policies use `auth.uid()` ownership checks for user-accessible integration data.

The reproducible, read-only SQL check is in [tests/security/supabase-posture.sql](../tests/security/supabase-posture.sql). It performs catalog and privilege reads only; it does not change database objects or data.

## Supabase Security Advisor findings

The current Security Advisor returned three findings:

1. **Warning — Leaked Password Protection is disabled.** The project owner must enable this in Supabase Auth password security settings. This is a hosted Auth setting and was not changed during this QA-only task.
2. **Warning — `pg_net` is installed in the `public` schema.** Moving an extension is a database change and needs a dependency review and a planned migration. It was not changed on the live database.
3. **Info — RLS enabled without policies on `provider_credentials` and `provider_oauth_states`.** This is intentional server-only isolation. The audit also confirmed that client roles have no direct table privileges; do not add broad policies to silence this informational finding.

## Remaining production blockers

- **SSRF / DNS rebinding:** the monitor validates DNS A/AAAA answers, but the subsequent outbound fetch can resolve the hostname again. This leaves a DNS time-of-check/time-of-use gap. A controlled egress proxy or a tested IP-pinned transport with correct TLS hostname verification is required. The current checks do not prove full SSRF protection.
- **Browser session architecture:** the static GitHub Pages client stores the Supabase session in browser-accessible storage. A server-side session design using Secure, HttpOnly, SameSite cookies requires a server-capable host; static hosting alone cannot provide it.
- **Response security headers:** the current HTML meta policy is not equivalent to response-header CSP and cannot provide `frame-ancestors`. Configure headers at a capable hosting layer before production.
- **OAuth and notifications:** provider sandbox flows and real delivery outcomes still need authorized owner-managed test accounts and credentials. No secrets are included in this repository.
- **Auth configuration:** leaked-password protection remains an owner action. Confirm redirect allowlists, signup policy, rate limits, and CAPTCHA configuration in the hosted Auth settings.
- **Independent validation:** account-isolation tests with two separate accounts, Android device testing, session-expiry/recovery tests, and an authorized independent penetration test remain outstanding.

## Scope and change control

This audit did not alter the live database, Auth settings, Edge Function deployments, or production hosting. Work remains on `qa/playwright-coverage-after-oauth`; PR #43 remains unmerged. Billing and payment features remain out of scope.

## Follow-up hardening changes prepared on QA

- Salesforce PKCE verifier storage was separated from `state_hash`. A reviewed migration adds dedicated encrypted verifier ciphertext and IV columns; the OAuth callback now looks up the pure SHA-256 state digest and decrypts the verifier from those columns.
- Notification dispatch now makes one provider send attempt per reserved delivery. It no longer automatically retries an ambiguous provider failure, because the remote service may have accepted a message even if its response was lost. Such failures remain recorded for manual review.
- Scheduled outbound endpoint monitoring is now deliberately fail-closed on the QA branch. The previous DNS preflight followed by an ordinary hostname fetch had a DNS rebinding/time-of-check-to-time-of-use gap. Since no verified pinned-egress proxy exists, the function returns HTTP 503 before contacting user-controlled endpoints. This temporarily pauses endpoint monitoring; it is safer than claiming SSRF protection that has not been implemented.
- Static regression checks now enforce the fail-closed monitor behavior, single-attempt notifications, and separate PKCE columns.

## Changes not applied to the live Supabase project

The SQL migration is present in the repository but has **not** been applied. The live Edge Functions have **not** been redeployed. This is intentional: schema migration and Edge Function deployment must be tested together in a separate Supabase development branch before production changes.

## Remaining owner / infrastructure actions

1. Enable Supabase Auth leaked-password protection in the project dashboard.
2. Review the dependencies of `pg_net`, then move the extension out of `public` using a reviewed migration.
3. Provision and validate a controlled egress proxy that pins the destination IP and preserves TLS hostname verification. Only after that can outbound monitoring be safely re-enabled.
4. Deploy a server-side session architecture with Secure, HttpOnly, SameSite cookies on a server-capable host; GitHub Pages alone cannot provide it.
5. Configure response-header CSP and other security headers at the hosting layer.
6. Configure and test Slack, HubSpot, Salesforce, and Resend sandbox apps using owner-controlled credentials.
7. Complete authorized device/session/account-isolation tests and an independent penetration test.

The QA branch does not claim these owner- and infrastructure-dependent tasks are complete.

## Additional pg_net dependency review

A read-only live check found:
- The `pg_cron` job `nexora-monitor-integrations-minute` calls `net.http_post` every minute.
- `net.http_request_queue` currently contains 0 queued requests.
- `net._http_response` currently contains 360 stored response rows.
- No tables were listed in `supabase_functions`; the only listed `net` tables were the pg_net queue and response table.

Supabase documents that moving pg_net out of the flagged extension registration schema requires dropping and recreating the extension with `SCHEMA extensions`, because pg_net is non-relocatable. Dropping it also deletes queued requests and stored responses. The queue is empty, but 360 stored responses remain, so the extension must not be dropped until the owner decides whether those records need preserving and approves the maintenance window. The existing cron command also needs a post-migration smoke test. See the [Supabase pg_net documentation](https://supabase.com/docs/guides/database/extensions/pg_net).

The Security Advisor finding is therefore documented and its dependency impact is measured; it is not marked fixed.
