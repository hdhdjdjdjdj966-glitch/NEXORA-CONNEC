# External Connections and Notifications

## Implemented server-side foundation

- OAuth connection lifecycle is implemented for Slack, HubSpot, and Salesforce.
- The browser starts OAuth but never receives provider client secrets or access/refresh tokens.
- OAuth state is random, stored as a one-time hash, expires after 10 minutes, and is deleted before token exchange.
- Provider access and refresh tokens are encrypted with AES-256-GCM before they are stored.
- Provider credential and OAuth state tables deny direct access to `anon` and `authenticated`; only server-side service-role code accesses them.
- Workspace users can read only their own provider connection metadata.
- Slack channel discovery uses the connected bot token and only lists channels where the bot is already a member.
- Notification preferences are stored per workspace owner with RLS.
- Monitoring alert creation and resolution call the server-side notification dispatcher.
- Email delivery uses Resend; Slack delivery uses the connected Slack bot. Delivery attempts are retried up to three times and recorded in `notification_deliveries`.
- Custom outbound webhooks are intentionally not enabled. Arbitrary destination URLs would introduce SSRF and abuse risks without a separate signed-delivery and destination-validation design.

## Provider app setup — authorized project owner only

The following settings are read only by Supabase Edge Functions. Do not put them in GitHub, browser JavaScript, this page, or a chat message.

| Provider | Required server settings |
| --- | --- |
| Slack | `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` |
| HubSpot | `HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET` |
| Salesforce | `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET` |
| All OAuth providers | `NEXORA_OAUTH_ENCRYPTION_KEY` |

OAuth callback URL to register in each provider app:

`https://eedjvenirllpcwaasbjn.supabase.co/functions/v1/provider-oauth`

The encryption setting must be a base64-encoded, cryptographically random 32-byte key. Generate and store it only through an authorized adult project owner's secure environment. Never commit it to the repository.

The provider app must use the callback URL above exactly. Review the requested scopes and grant only the access required. For Slack, the app needs the bot scopes shown in the External Connections page and the bot must be invited to the target channel.

## External notification setup — authorized project owner only

Email delivery requires:

- `RESEND_API_KEY`
- `NEXORA_FROM_EMAIL` set to a sender domain/address verified with the email provider.

Slack delivery requires a completed Slack OAuth connection, the required bot scopes, and a selected channel.

Until those settings are configured, the UI reports the channels as unavailable and the test action returns a configuration error. No successful delivery is simulated.

## Deployment and verification

The following Edge Functions are deployed in the NEXORA CONNECT Supabase project:

- `provider-oauth` — OAuth start, callback, status, Slack channel listing, and disconnect.
- `notification-dispatch` — authenticated test delivery and internal alert delivery.
- `monitor-integrations` — invokes the notification dispatcher when a new alert opens or an alert resolves.

All provider token exchange and notification sends happen server-side. The static browser client uses only the Supabase publishable key.

The Playwright browser suite covers route navigation, dialogs, and mobile viewport behavior. It does not sign into real provider accounts or claim that a real email/Slack message was delivered. Physical-device checks and provider sandbox authorization still need to be completed after the authorized project owner configures the required provider apps and secrets.

## Deliberately deferred

Payment processing, subscriptions, invoices, and checkout are outside this implementation. They remain disabled until the user requests that work with their parents involved.
