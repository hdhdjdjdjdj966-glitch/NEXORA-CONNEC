# NEXORA CONNECT — Billing Security Test Matrix

**Execution status: NOT RUN.** This is a test specification, not evidence that billing security has been verified. The current application has no payment provider, checkout endpoint, billing database tables, or live payment collection.

## Scope and safety

Run these cases only after an authorized owner approves a provider and a sandbox implementation exists. Use provider test accounts and synthetic workspace data only. Never use real card or bank details. Do not enable live mode for these tests.

## Identity and workspace isolation

| ID | Test | Expected result | Status |
|---|---|---|---|
| IAM-01 | Signed-out visitor requests billing records | Request denied; no private metadata returned | NOT RUN |
| IAM-02 | User A requests User B's billing customer record | No record disclosed; access denied or not found | NOT RUN |
| IAM-03 | User A requests User B's subscription or invoice | No record disclosed; access denied or not found | NOT RUN |
| IAM-04 | User A changes workspace ID in a request | Server derives/validates workspace membership; tampering denied | NOT RUN |
| IAM-05 | Authenticated browser attempts direct INSERT/UPDATE/DELETE on billing tables | Denied by database grants/RLS | NOT RUN |
| IAM-06 | User signs out or session expires during billing page use | Private state cleared; further requests require authentication | NOT RUN |

## Checkout request integrity

| ID | Test | Expected result | Status |
|---|---|---|---|
| CHK-01 | Request checkout for a plan in the server-side catalog | Server creates a sandbox session only after authorization | NOT RUN |
| CHK-02 | Client alters plan key, price, or currency | Server ignores client price fields and rejects unknown plans | NOT RUN |
| CHK-03 | Client supplies another workspace ID | Server verifies membership and refuses unauthorized workspace | NOT RUN |
| CHK-04 | Client submits an unapproved return URL | Request rejected; redirect allowlist enforced | NOT RUN |
| CHK-05 | Rapid repeated checkout requests | Rate limits/idempotency prevent unwanted duplicate sessions | NOT RUN |
| CHK-06 | Checkout provider unavailable or times out | Safe error shown; no false paid status or entitlement granted | NOT RUN |

## Webhook authenticity and event processing

| ID | Test | Expected result | Status |
|---|---|---|---|
| WH-01 | Valid provider signature and supported event | Event accepted and processed once | NOT RUN |
| WH-02 | Missing, invalid, or altered signature | Request rejected; no billing state changed | NOT RUN |
| WH-03 | Same provider event delivered twice | Unique event key makes processing idempotent | NOT RUN |
| WH-04 | Older event arrives after a newer state | Subscription state does not regress | NOT RUN |
| WH-05 | Malformed or unsupported event | Safely rejected or quarantined; no entitlement granted | NOT RUN |
| WH-06 | Webhook processing fails midway and retries | Transaction/retry design avoids partial duplicate effects | NOT RUN |
| WH-07 | Provider event references unknown customer/workspace | No automatic cross-workspace association; event quarantined | NOT RUN |

## Subscription and invoice lifecycle

| ID | Test | Expected result | Status |
|---|---|---|---|
| LIFE-01 | Sandbox payment succeeds | Paid entitlements activate only after verified provider confirmation | NOT RUN |
| LIFE-02 | Payment is declined or fails | Paid entitlements remain inactive or follow approved grace policy | NOT RUN |
| LIFE-03 | Renewal succeeds | Period and invoice state update from verified provider event | NOT RUN |
| LIFE-04 | Renewal fails | State changes according to documented dunning/grace policy | NOT RUN |
| LIFE-05 | Cancellation at period end | Access ends at the verified period boundary | NOT RUN |
| LIFE-06 | Immediate cancellation | Access changes only after provider-confirmed lifecycle state | NOT RUN |
| LIFE-07 | Refund or chargeback | Invoice/payment state and entitlements follow approved policy | NOT RUN |
| LIFE-08 | Invoice URL is modified to another customer's URL | Server refuses to display an unowned or untrusted URL | NOT RUN |

## Secrets, privacy, and audit

| ID | Test | Expected result | Status |
|---|---|---|---|
| OPS-01 | Inspect browser bundle and repository | No provider secret, service-role key, or payment credential present | NOT RUN |
| OPS-02 | Trigger provider/backend error | Logs and UI redact secrets and sensitive payment data | NOT RUN |
| OPS-03 | Review billing audit trail | State changes have actor, workspace, event reference, and timestamp | NOT RUN |
| OPS-04 | Review retention and deletion process | Retention is documented and deletion/export behavior is approved | NOT RUN |
| OPS-05 | Review database access with separate test accounts | RLS and grants enforce least privilege | NOT RUN |

## Evidence required to mark a case passed

For each test, record the date, tester role (not personal credentials), environment, test case ID, outcome, sanitized request/event reference, and relevant log or CI run. Never attach secrets, full webhook signatures, payment credentials, or real customer financial data.

A case may be marked **PASS** only after it has been executed against the approved sandbox implementation and evidence has been reviewed. Static source checks do not count as passing runtime authorization, checkout, webhook, or payment lifecycle tests.

## Release gate

Do not enable live payment collection until all applicable cases pass in sandbox, the provider and business owner approve legal/tax/refund/cancellation terms, production secrets are held only server-side, independent access-control review is complete, and a separate go-live approval is recorded.
