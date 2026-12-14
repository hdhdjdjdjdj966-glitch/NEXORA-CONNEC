# NEXORA CONNECT — Billing Security Test Plan

**Status:** test plan only. No billing tables exist as a result of this document, no SQL is executed, and no payment provider is connected.

## Scope and evidence rules

This plan applies only after the billing schema and trusted backend have been implemented and reviewed. The current GitHub Pages billing screen is a non-transactional prototype. Static source checks cannot prove database RLS, webhook authenticity, checkout behavior, or payment lifecycle correctness.

For every test, record: test ID, build/commit, environment, test account/workspace IDs (synthetic only), setup, action, expected result, actual result, timestamp, and reviewer. Redact personal data and never record card data, secrets, access tokens, or raw webhook signing secrets.

## A. Workspace isolation and database permissions

| ID | Test | Expected result |
|---|---|---|
| DB-01 | Workspace A user queries Workspace B customer records | No rows or authorization denial |
| DB-02 | Workspace A user queries Workspace B subscriptions | No rows or authorization denial |
| DB-03 | Workspace A user queries Workspace B invoices | No rows or authorization denial |
| DB-04 | Anonymous role queries any billing table | Denied |
| DB-05 | Authenticated browser role attempts INSERT/UPDATE/DELETE on billing state | Denied |
| DB-06 | Workspace member without billing-read permission queries billing data, if roles are introduced | Denied |
| DB-07 | Service/backend writes a record for an unauthorized workspace | Backend rejects before write |
| DB-08 | User changes workspace ID in request body or URL | Backend derives/validates membership and rejects cross-workspace access |

Implementation notes:
- Verify RLS is enabled and forced where appropriate for every exposed billing table.
- Verify grants and policies independently; RLS does not replace correct SQL grants.
- Test using two genuinely separate test identities and workspaces, not only mocked UI state.
- Ensure foreign keys and unique constraints prevent cross-workspace associations and duplicate provider IDs.
- Never assume a workspace-membership table name. Inspect the deployed schema and reuse its actual authorization model.

## B. Checkout request integrity

| ID | Test | Expected result |
|---|---|---|
| CH-01 | User submits an unknown plan key | Rejected; no checkout session |
| CH-02 | User changes amount or currency in client request | Ignored or rejected; server catalog is authoritative |
| CH-03 | User changes workspace identifier | Membership validation rejects unauthorized workspace |
| CH-04 | User submits a return URL outside the allowlist | Rejected |
| CH-05 | User repeats checkout creation rapidly | Rate limit/idempotency policy prevents duplicate unintended sessions |
| CH-06 | User is signed out or session expired | Request rejected |
| CH-07 | Provider is unavailable or times out | Safe error; no false subscription activation |
| CH-08 | Browser returns to success URL without a verified provider event | Paid entitlements remain inactive |

## C. Webhook authenticity and processing

| ID | Test | Expected result |
|---|---|---|
| WH-01 | Valid provider signature and supported event | Accepted and processed |
| WH-02 | Missing or invalid signature | Rejected; no billing-state mutation |
| WH-03 | Body is altered after signing | Signature verification fails |
| WH-04 | Same provider event is delivered twice | Second delivery is idempotent |
| WH-05 | Older event arrives after a newer state | Newer verified state is not regressed |
| WH-06 | Unknown event type | Safely ignored or quarantined and logged |
| WH-07 | Malformed event fields | Rejected without partial state mutation |
| WH-08 | Processing fails after event receipt | Retry/reconciliation recovers without duplicate side effects |
| WH-09 | Event references a customer/subscription owned by another workspace | Rejected and audited |
| WH-10 | Provider retries after timeout | One effective state transition only |

Webhook implementation must verify the signature using the provider's documented method and the original raw request bytes before trusting parsed fields. Store provider event IDs under a unique constraint. Keep event processing transactional where possible, and use an outbox/worker pattern for external side effects.

## D. Subscription lifecycle and entitlements

| ID | Test | Expected result |
|---|---|---|
| SUB-01 | Verified successful initial payment | Server grants only the purchased plan's approved entitlements |
| SUB-02 | Failed/declined initial payment | Paid entitlements remain inactive |
| SUB-03 | Successful renewal | Period and status update from verified provider state |
| SUB-04 | Failed renewal | Status and any grace period follow reviewed policy |
| SUB-05 | Cancellation at period end | Access ends at the verified period end |
| SUB-06 | Immediate cancellation | Access changes according to approved cancellation policy |
| SUB-07 | Refund or chargeback | Entitlements and invoice/payment records reconcile according to approved policy |
| SUB-08 | Duplicate or stale event | No duplicate or regressive entitlement change |
| SUB-09 | Client edits local storage or DOM to show Pro/Team | Protected server operations still enforce actual server-side entitlement |
| SUB-10 | Subscription state cannot be reconciled with provider | Fail closed for privileged entitlements and raise an operational alert |

## E. Invoice and privacy controls

- Invoice records use integer minor units for amounts; no floating-point monetary arithmetic.
- Currency is a validated ISO 4217 code supported by the chosen provider and business.
- Invoice URLs are provider-hosted, ownership-checked, and restricted to approved provider domains.
- Users cannot enumerate invoice IDs or access another workspace's invoices.
- Logs contain correlation IDs and minimal redacted metadata, not card details, secrets, or raw credentials.
- Retention, export, deletion, and audit access are documented before onboarding external customers.

## F. Operational readiness

- Alert on webhook signature failures, repeated processing failures, reconciliation drift, and provider outages.
- Monitor webhook queue age, retry count, idempotency conflicts, and subscription reconciliation.
- Rotate provider secrets through secure server-side secret storage; never commit secrets to Git.
- Back up billing records and test restoration in a non-production environment.
- Document incident response, refunds, disputes, cancellation support, and provider escalation contacts.

## Release gates

Do not enable sandbox or live transactions until:
1. An authorized adult/business owner has selected and approved the provider, merchant account, business model, pricing, tax, refund, privacy, and cancellation terms.
2. The actual deployed schema and workspace authorization model have been reviewed.
3. The trusted backend, signature verification, idempotency, reconciliation, and server-side entitlement enforcement are implemented.
4. Tests DB-01 through DB-08, CH-01 through CH-08, WH-01 through WH-10, and SUB-01 through SUB-10 have passing evidence in a sandbox.
5. A separate owner-approved go-live review is completed before any live payment collection.

Until then, the current plan preview remains local-only and payment collection stays disabled.
