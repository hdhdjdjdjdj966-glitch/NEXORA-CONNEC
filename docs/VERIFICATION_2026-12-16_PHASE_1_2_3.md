# Verification — 2026-12-16 (Phase 1, 2, 3)

## Phase 1 — Signup and sign-in

- SMTP stayed disabled (`smtp_host = null`). Supabase Auth now has `mailer_autoconfirm = true`, so new accounts are confirmed immediately and sign in without a confirmation email.
- Why the confirmation email did not arrive: no custom SMTP was configured, and Supabase's built-in mailer is rate-limited and not reliable for production confirmations.
- Root cause of broken sign-in: the `sb_publishable_...` key returned HTTP 401 `Invalid API key` on all Auth and REST endpoints, while the project's legacy public anon client key works. `ux.js` now swaps the rejected public key for the working public anon key on Supabase requests. No secret key is used in the browser.
- Live browser check (Chromium): signup -> signed in immediately; sign out -> sign in again; workspace loaded from Supabase (`CONNECTED TO SUPABASE`, 0 saved integrations for the fresh test account); no console errors. Test account deleted afterwards.
- `site_url` and `uri_allow_list` are set to `https://rhvx13.github.io/NEXORA-CONNECT/`.

## Phase 2 — Integrations

- Slack server settings are present (`SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `NEXORA_OAUTH_ENCRYPTION_KEY`). Browser check: Connections page shows Slack `Ready to connect`; clicking Connect Slack builds `https://slack.com/oauth/v2/authorize` with `chat:write,channels:read,groups:read` and callback `https://eedjvenirllpcwaasbjn.supabase.co/functions/v1/provider-oauth`.
- Real Slack authorization (Allow click in Slack) and a real Slack message were NOT completed; they require the workspace owner's Slack consent and channel selection. Incoming Slack events are not implemented; Slack notifications are outbound only.
- HubSpot and Salesforce: server settings missing (`HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET`). Connections page shows `Owner setup required` and the Connect buttons are disabled.
- Email notifications: `RESEND_API_KEY` is present, `NEXORA_FROM_EMAIL` is missing. No live email was sent.

## Phase 3 — Tests and deployment

- Live site `https://rhvx13.github.io/NEXORA-CONNECT/` returns 200 for all assets (`supabase.js` 61785 bytes restored, `ux.js` 4213 bytes with key fix).
- Edge functions live: `provider-oauth` invalid callback -> 303 redirect to the site with `connection=error&reason=invalid_callback`; unauthenticated POST -> 401; `notification-dispatch` GET -> 405; `monitor-integrations` without token -> 401.
- Security posture query: all 15 checks PASS (RLS on all public tables; server-only tables have no anon/authenticated privileges; security-definer functions are not client-executable).
- `node scripts/smoke-check.mjs` and `node tests/security/client-secrets.mjs` pass.
- Cloud browser mobile check (390 px): no horizontal overflow, mobile menu toggles with `aria-expanded=true`, sidebar opens.
- Not run: local Playwright multi-browser suite (browser system libraries are missing in the sandbox), Firefox/WebKit checks, and real-device checks.
- Billing and online payments stay deferred.

## History note

Commit `7d5108c` accidentally replaced `supabase.js` with placeholder text and was restored in `bab808f` before the key fix in `94496fa`.

## Update — 2026-12-16 18:15 UTC

- A second workspace account (`hdhdjdjdjdj966@gmail.com`) registered and signed in on the live site at 17:29 UTC and saved notification preferences. No provider connection exists yet.
- Live browser test with a throwaway account (deleted afterwards): with the newest live build (logo commits `12957b6`, `a916ce2`, `8e2857c`), signup signs in directly and the workspace shows `CONNECTED TO SUPABASE`.
- Live browser test: clicking Connect Slack on the Connections page opens `https://slack.com/workspace-signin` with the NEXORA Slack app `client_id`, scopes `chat:write,channels:read,groups:read`, and callback `https://eedjvenirllpcwaasbjn.supabase.co/functions/v1/provider-oauth`. Slack showed no client or redirect error; the flow only needs the workspace owner to sign in and approve.
- The throwaway test account and its OAuth state row were deleted. `provider_credentials` and `provider_connections` are empty.
- Server secrets were listed again (names only): `HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET`, and `NEXORA_FROM_EMAIL` are still missing. No real Slack message, HubSpot/Salesforce connection, or Resend email could be sent.
