# NEXORA CONNECT — Final Release Gate

Last reviewed: 2026-12-15
Reviewed production commit: `671abba36ceeb8c443e7e98f93a84fc6f0fff19d`

This is the authoritative release checklist for the current prototype. A checked item means there is recorded evidence; an item marked BLOCKED or NOT RUN must not be described as complete. Passing GitHub Pages CI is not proof of production security or end-to-end behavior.

## Verified in repository / CI

- [x] Main branch contains the accessible active-navigation change from PR #36.
- [x] PR #36 validation workflow completed successfully.
- [x] GitHub Pages deployment run #49409860179 completed successfully.
- [x] Deployment build passed JavaScript syntax validation and static application-integrity checks.
- [x] Deployment artifact upload and Pages deployment jobs completed successfully.
- [x] Static source checks cover selected dangerous browser APIs, HTML escaping paths, secret-like strings, and navigation route consistency.
- [x] The current product documentation distinguishes prototype capabilities from production capabilities.

Evidence:
- PR #36: https://github.com/rhvx13/NEXORA-CONNECT/pull/36
- Validation run: https://github.com/hdhdjdjdj966-glitch/NEXORA-CONNECT/actions/runs/49405014853
- Deployment run: https://github.com/hdhdjdjdj966-glitch/NEXORA-CONNECT/actions/runs/49409860179
- Production readiness record: docs/PRODUCTION_READINESS.md

## Application and user acceptance — NOT RUN

- [ ] Run the Android/mobile checklist in a real browser and record device/browser versions.
- [ ] Verify sign-up, sign-in, sign-out, recovery, expired sessions, and refresh behavior on the deployed origin.
- [ ] Verify two independently created accounts cannot read, modify, or delete each other's records.
- [ ] Exercise every navigation item, form, dialog, empty state, loading state, error state, and destructive action.
- [ ] Verify keyboard-only operation and screen-reader announcements.
- [ ] Run browser-based end-to-end tests in a supported browser automation environment.
- [ ] Test backup restoration and incident recovery.

No browser E2E or manual device test is claimed by the current static CI workflows.

## Security — BLOCKED / NOT VERIFIED

- [ ] Replace browser-localStorage Auth session architecture with a maintained server-side session/BFF design using Secure, HttpOnly, SameSite cookies, CSRF defenses, and a suitable Content Security Policy.
- [x] Fail closed: QA monitor now returns HTTP 503 before contacting user-controlled endpoints until a DNS-pinned egress proxy or verified pinned transport is deployed. This prevents the known DNS rebinding/TOCTOU path but temporarily pauses scheduled endpoint checks.
- [ ] Provision and validate a controlled egress proxy or transport that pins the resolved destination while preserving TLS hostname verification. Only then may outbound monitoring be re-enabled.
- [ ] Add outbound egress controls, redirect re-validation, response/time limits, and abuse/rate limits at the server boundary.
- [ ] Have an independent security professional review the app and execute an authorized penetration test.
- [ ] Review Supabase Advisor findings with the project owner: leaked-password protection is disabled, and pg_net is registered in public. A read-only review found the cron job `nexora-monitor-integrations-minute` depends on `net.http_post`, the queue is empty, and 360 stored response rows would be lost if pg_net were dropped/recreated. Do not migrate until the owner decides whether to preserve those responses and approves the maintenance window.
- [ ] Define retention, export, deletion, backup retention, incident response, and access-review procedures.

Static source checks do not close these requirements.

## Monitoring and integrations — PARTIAL

- [ ] Scheduled endpoint checks are currently paused on the QA branch as a fail-closed SSRF mitigation. Re-enable only after a DNS-pinned egress proxy is deployed and independently tested.
- [ ] Verify monitoring against owner-controlled endpoints under normal, failure, timeout, redirect, and recovery conditions after safe egress is available.
- [ ] Complete provider OAuth validation with real provider sandbox apps. Salesforce PKCE S256 is implemented in the QA branch; Slack and ordinary HubSpot OAuth PKCE support remains unverified. Verify registered apps, exact redirect allowlists, encrypted token storage, refresh, revoke, and audit.
- [x] Remove automatic retries after ambiguous provider failures; each reserved notification now has one send attempt to avoid duplicate messages when the provider accepted a request but its response was lost.
- [ ] Complete live email/Slack delivery tests and owner-reviewed recovery/reconciliation for interrupted or ambiguous sends. Idempotency suppresses duplicate claims but is not exactly-once delivery. Custom webhooks are not implemented.
- [ ] Add operational dashboards, alert routing, on-call ownership, and tested recovery procedures.

The External Connections catalogue and local notification preferences are not live provider integrations or outbound delivery.

## Billing and commercial launch — BLOCKED

- [x] Non-transactional plan comparison and local plan preview are documented as prototype-only.
- [ ] An authorized adult/business owner establishes the legal merchant account and confirms provider eligibility.
- [ ] Owner reviews applicable tax, invoicing, privacy, consumer-protection, refund, cancellation, and support obligations with qualified professionals.
- [ ] Choose a payment provider and configure sandbox credentials only in a trusted server-side secret store.
- [ ] Implement server-created checkout, signed webhook verification, idempotent event processing, immutable payment/invoice records, subscription lifecycle, cancellation/refund handling, reconciliation, customer portal, and server-enforced entitlements.
- [ ] Execute sandbox tests for success, decline, duplicate webhook, refund, cancellation, renewal, and failed renewal.
- [ ] Complete a separate authorized go-live review before enabling live transactions.

No payment processor, checkout, live subscription, or invoice issuance is currently implemented. Do not collect card details in NEXORA.

## QA branch changes — NOT DEPLOYED

- GitHub username references and browser/Auth redirect URLs have been updated to `rhvx13` in the QA branch. The Supabase Auth Site URL and redirect allowlist still require confirmation by the authorized project owner.
- OAuth and notification CORS allowlists and the OAuth callback return URL use the renamed GitHub Pages origin in the QA branch.
- OAuth callback routing now derives and validates the provider identifier from the returned state value, rather than depending on a provider-specific query parameter.
- Salesforce OAuth PKCE S256 uses a dedicated encrypted verifier column in the QA source. A migration adding the ciphertext and IV columns is prepared but not applied; deploy the migration and matching Edge Function together in a Supabase development branch first. HubSpot token exchange/refresh uses the date-versioned OAuth endpoint. Real provider sandbox round trips remain untested.
- QA branch head: `14ea1f94676366395739cad0b68f09e574a7ab54`. PR #43 remains open and unmerged.
- On code head `689107aa7cd8c3f1484166a7ba59d5e38e199d70`, PR validation and Supabase Edge Function type checks passed.
- Browser workflow run [#49656522458](https://github.com/rhvx13/NEXORA-CONNECT/actions/runs/49656522458) was cancelled before Playwright jobs were created. An earlier run [#49656328090](https://github.com/rhvx13/NEXORA-CONNECT/actions/runs/49656328090) was cancelled during browser installation, so it produced no completed browser-test results. A prior, older QA head passed the four Playwright projects, but that does not verify the current head.
- Browser workflow concurrency was changed to avoid cancelling in-progress runs on branch updates. Latest validation run #49662979520 passed all substantive checks on the current head; browser run #49662980145 is queued and has not started its jobs yet.
- Live Supabase functions remain at `provider-oauth` v2, `notification-dispatch` v1, and `monitor-integrations` v9; no QA functions or migrations have been deployed. The live functions therefore do not yet contain these QA hardening changes.
- DNS rebinding/TOCTOU is mitigated on the QA branch by disabling outbound endpoint checks entirely until pinned egress exists. This is not a completed proxy solution; monitoring is paused and arbitrary custom webhook delivery remains disabled.
- A static meta CSP and strict-origin referrer policy were added in QA; they do not replace a response-header CSP, `frame-ancestors`, or a server-side HttpOnly session architecture.

## Release decision

**Current decision: NOT APPROVED for production customers or paid subscriptions.**

The current GitHub Pages deployment is a published prototype. It has working pieces of account-scoped storage and endpoint monitoring, but the security architecture, third-party integrations, outbound notifications, real billing, and independent/manual verification gates above remain open.

Only change this decision when each applicable gate has evidence attached to the repository and reviewed by the responsible owner. Never convert a planned task, UI placeholder, static assertion, or successful deployment into a claim of completed production readiness.

## Security hardening follow-up — 2026-12-15

- [x] Prepare a migration for dedicated Salesforce PKCE verifier ciphertext and IV columns; update QA OAuth code to use the pure state hash and separate encrypted verifier fields.
- [x] Change notification delivery to one provider attempt per reserved event, avoiding automatic retries after ambiguous outcomes.
- [x] Disable scheduled outbound endpoint checks on QA until DNS-pinned egress is implemented; no user-controlled destination is contacted by the monitor.
- [x] Extend automated security regression assertions for all three changes.
- [ ] Apply the PKCE migration and deploy matching Edge Functions in an isolated Supabase development branch; run real provider sandbox callbacks before production.
- [ ] Enable leaked-password protection in Supabase Auth and review/move pg_net out of public only after dependency analysis.
- [ ] Complete server-side HttpOnly sessions, response-header security policy, provider sandboxes, manual device/account isolation tests, and independent penetration testing.

- Latest security regression and static integrity checks passed on head `14ea1f94676366395739cad0b68f09e574a7ab54`; Edge Function type-check passed on the immediately preceding code head after the function changes. The current browser matrix remains queued.
