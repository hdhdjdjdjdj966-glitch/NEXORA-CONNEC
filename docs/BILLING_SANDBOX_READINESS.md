# NEXORA CONNECT — Billing and Payments Readiness

## Current verified scope

The billing page is a safe, non-transactional prototype:
- Shows Free as the current prototype tier and states that no paid subscription is active.
- Compares Free, Pro, and Team. Pro and Team are planned only; no prices or commercial commitments have been set.
- Allows a device-local plan preview. This is a display preference only and does not alter account entitlements or create a subscription.
- Shows payment provider as not connected, no payment method stored, and no next billing date.
- Shows an empty invoice history. It does not fabricate invoices, receipts, tax documents, or payment events.
- Does not collect card numbers, CVC/CVV, bank account details, or billing credentials.
- Does not call a payment provider, create checkout sessions, or collect money.

## Production architecture required before live billing

1. **Business ownership and compliance**
   - An authorized adult/business owner establishes and verifies the merchant account.
   - Confirm supported countries, legal entity, tax registration, pricing, currency, refunds, cancellation, consumer disclosures, privacy terms, and customer support obligations.
   - Obtain provider approval for the intended SaaS product and business model.

2. **Server-side checkout**
   - Create checkout sessions only from a trusted backend after authenticating the user and verifying workspace ownership.
   - Resolve plan identifiers against a server-controlled catalog; never trust client-supplied prices or entitlement claims.
   - Use provider-hosted checkout so raw card details never pass through NEXORA.
   - Add CSRF/state protections, strict return URL allowlists, request validation, rate limits, and audit events.

3. **Webhook processing**
   - Verify provider signatures against the raw request body.
   - Store provider event IDs with a unique constraint and process idempotently.
   - Reject stale or malformed events and safely handle out-of-order delivery.
   - Never grant access based only on a browser redirect or a client-side success message.

4. **Persistent billing records**
   - Model customers, subscriptions, invoices, payment attempts, refunds, and provider events with immutable provider IDs.
   - Apply RLS to owner-scoped read access; writes to payment state must be restricted to trusted server code.
   - Keep secrets in server-side secret storage only.
   - Keep a full audit trail for every state transition.

5. **Subscription lifecycle and entitlements**
   - Handle trialing, active, past_due, unpaid, canceled, paused, refunded, and expired states where supported.
   - Handle renewal, failed renewal, grace periods, cancellation at period end, immediate cancellation, refund, and chargeback.
   - Enforce plan limits on the server for every protected operation; hiding UI buttons is not authorization.

6. **Customer controls and records**
   - Provide a secure provider-hosted customer portal for payment method updates and cancellation.
   - Display invoice metadata and provider-hosted invoice/receipt URLs only after verifying ownership.
   - Support data export, deletion/retention requirements, and clear support contact paths.

## Sandbox verification matrix

- Successful checkout activates the expected plan only after a verified webhook.
- Declined/failed payment leaves paid entitlements inactive.
- Duplicate webhook is idempotent and creates no duplicate invoice or entitlement.
- Out-of-order webhook does not revert a newer subscription state.
- Renewal success and failure update the subscription state correctly.
- Cancellation at period end preserves access only until the verified end timestamp.
- Immediate cancellation, refund, and chargeback revoke or adjust entitlements according to reviewed policy.
- A user cannot read or modify another workspace's billing records.
- Client-side plan or price tampering cannot grant paid access.
- Webhook signature failure is rejected and audited.

## Go-live gate

Live payment collection remains disabled until an authorized adult/business owner completes provider onboarding and legal/compliance review, the backend implementation is deployed, all sandbox tests pass, and a separate explicit go-live decision is made. The current static GitHub Pages frontend is not a secure payment backend.
