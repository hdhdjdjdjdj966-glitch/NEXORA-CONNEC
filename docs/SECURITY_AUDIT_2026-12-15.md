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
