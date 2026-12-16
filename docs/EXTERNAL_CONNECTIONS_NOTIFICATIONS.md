# External Connections and Notifications

## Implemented server-side foundation

- OAuth connection lifecycle is implemented for Slack, HubSpot, and Salesforce.
- The browser starts OAuth but never receives provider client secrets or access/refresh tokens.
- OAuth state is random, embeds the provider identifier so callbacks can be routed without relying on provider-specific query-string preservation, expires after 10 minutes, and is atomically deleted before token exchange. The callback verifies that the returned provider identifier matches the state record. Salesforce authorization-code flow uses PKCE S256; its verifier is encrypted before being stored in the one-time state record and is submitted only during the matching token exchange.
- Provider access and refresh tokens are encrypted with AES-256-GCM before they are stored.
- Provider credential and OAuth state tables deny direct access to `anon` and `authenticated`; only server-side service-role code accesses them.
- Workspace users can read only their own provider connection metadata.
- Slack channel discovery uses the connected bot token and only lists channels where the bot is already a member.
- Notification preferences are stored per workspace owner with RLS.
- Monitoring alert creation and resolution call the server-side notification dispatcher.
- Email delivery uses Resend; Slack delivery uses the connected Slack bot. Each reserved delivery gets a single provider attempt and is recorded in `notification_deliveries`; ambiguous outcomes are not retried automatically.
- Custom outbound webhooks are intentionally not enabled. Arbitrary destination URLs would introduce SSRF and abuse risks without a separate signed-delivery and destination-validation design.

## Provider app setup — authorized project owner only

The following settings are read only by Supabase Edge Functions. Do not put them in GitHub, browser JavaScript, this page, or a chat message.

| Provider | Required server settings |
| --- | --- |
| Slack | `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` |
| HubSpot | `HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET` |
| Salesforce | `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET`; optional `SALESFORCE_AUTH_BASE_URL` (`https://login.salesforce.com` or sandbox `https://test.salesforce.com`) |
| All OAuth providers | `NEXORA_OAUTH_ENCRYPTION_KEY` |

OAuth callback URL to register in each provider app:

`https://eedjvenirllpcwaasbjn.supabase.co/functions/v1/provider-oauth`

The encryption setting must be a base64-encoded, cryptographically random 32-byte key. Generate and store it only through an authorized adult project owner's secure environment. Never commit it to the repository.

The provider app must use the callback URL above exactly. The browser return URL and CORS origin use `https://rhvx13.github.io/NEXORA-CONNECT/`. The authorized project owner must also update the Supabase Auth Site URL and redirect allowlist to this exact URL. The Supabase OAuth callback URL above remains unchanged. Review the requested scopes and grant only the access required. Salesforce PKCE S256 is implemented. HubSpot token exchange and refresh use its date-versioned `/oauth/2026-03/token` endpoint instead of the deprecated v1 endpoint. Do not enable PKCE-required policies for Slack or ordinary HubSpot OAuth apps based on this implementation; provider support for those specific app flows has not been verified. HubSpot's documented PKCE requirement for its remote MCP server is a separate integration type and does not establish support for this CRM OAuth flow. For Slack, the app needs the bot scopes shown in the External Connections page and the bot must be invited to the target channel.

## External notification setup — authorized project owner only

Email delivery requires:

- `RESEND_API_KEY`
- `NEXORA_FROM_EMAIL` set to a sender domain/address verified with the email provider.

Slack delivery requires a completed Slack OAuth connection, the required bot scopes, and a selected channel.

Until those settings are configured, the UI reports the channels as unavailable and the test action returns a configuration error. No successful delivery is simulated.

## Deployment and verification

On 2026-12-16 the Supabase project `eedjvenirllpcwaasbjn` (ACTIVE_HEALTHY) received:

- Migration `20261215000100_add_oauth_pkce_verifier_columns` applied; `provider_oauth_states` now has `pkce_verifier_ciphertext` and `pkce_verifier_iv`.
- `provider-oauth` v3, `notification-dispatch` v2, and `monitor-integrations` v10 deployed with `verify_jwt` disabled (each function performs its own authentication).

Live HTTP checks after deployment:

- `GET /functions/v1/provider-oauth` without parameters returns 303 to `https://rhvx13.github.io/NEXORA-CONNECT/?connection=error&reason=invalid_callback#connections`.
- `OPTIONS` on `provider-oauth` and `notification-dispatch` returns 200 with `Access-Control-Allow-Origin: https://rhvx13.github.io`.
- `POST provider-oauth` with an invalid bearer token returns HTTP 401 `Your session is invalid or expired. Sign in again.`
- `GET notification-dispatch` returns 405 with the new CORS origin.
- `POST monitor-integrations` with a fake token returns 401 `Unauthorized.`

Still not verified: no provider secrets (`SLACK_*`, `HUBSPOT_*`, `SALESFORCE_*`, `RESEND_API_KEY`, `NEXORA_FROM_EMAIL`, `NEXORA_OAUTH_ENCRYPTION_KEY`) are set on the project, so no real OAuth callback, Slack message, or Resend email has been delivered. Supabase Auth Site URL, redirect allowlist, email confirmation, and leaked-password protection settings still need to be reviewed in the dashboard.

- `provider-oauth` — OAuth start, callback, status, Slack channel listing, and disconnect.
- `notification-dispatch` — authenticated test delivery and internal alert delivery.
- `monitor-integrations` — invokes the notification dispatcher when a new alert opens or an alert resolves; scheduled outbound endpoint checks stay paused until a DNS-pinned egress proxy exists.

All provider token exchange and notification sends happen server-side. The static browser client uses only the Supabase publishable key.

The Playwright browser suite covers route navigation, dialogs, and mobile viewport behavior. It does not sign into real provider accounts or claim that a real email/Slack message was delivered. Physical-device checks and provider sandbox authorization still need to be completed after the authorized project owner configures the required provider apps and secrets.

## Deliberately deferred

Payment processing, subscriptions, invoices, and checkout are outside this implementation. They remain disabled until the user requests that work with their parents involved.
