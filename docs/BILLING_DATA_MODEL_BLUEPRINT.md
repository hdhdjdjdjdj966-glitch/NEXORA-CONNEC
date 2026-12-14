# NEXORA CONNECT — Billing Data Model Blueprint

**Status:** design proposal only. This document does not create database objects, connect a payment provider, or enable payment collection.

## Design rules

- Treat the payment provider as the source of truth for payment execution; NEXORA stores a verified local record of provider events and resulting state.
- The browser may request a checkout session, but only a trusted server may create it after authenticating the user, checking workspace ownership, and resolving a plan from a server-controlled catalog.
- Never accept amount, currency, plan entitlements, subscription status, or workspace ownership as trusted client input.
- Never store PAN, CVC/CVV, bank credentials, provider secret keys, or raw payment credentials in NEXORA.
- Only a trusted backend using a service-role credential may write billing state. Do not grant browser roles direct INSERT, UPDATE, or DELETE access to billing tables.
- Every user-facing query must be scoped to a workspace the signed-in user is authorized to access.

## Proposed tables

Names are illustrative and must be reviewed against the existing schema before any migration.

### 1. `billing_customers`
- `id uuid primary key`
- `workspace_id uuid not null`
- `provider text not null`
- `provider_customer_id text not null`
- `created_at timestamptz not null`
- Unique: (`provider`, `provider_customer_id`) and (`workspace_id`, `provider`).
- No payment credentials or secret tokens.

### 2. `billing_subscriptions`
- `id uuid primary key`
- `workspace_id uuid not null`
- `customer_id uuid not null references billing_customers(id)`
- `provider text not null`
- `provider_subscription_id text not null`
- `plan_key text not null`
- `status text not null` constrained to the provider-supported lifecycle states.
- `current_period_start timestamptz`, `current_period_end timestamptz`
- `cancel_at_period_end boolean not null default false`
- `canceled_at timestamptz`, `updated_at timestamptz not null`
- Unique: (`provider`, `provider_subscription_id`).
- Status and period values are written only after verified provider events or trusted reconciliation.

### 3. `billing_invoices`
- `id uuid primary key`
- `workspace_id uuid not null`
- `subscription_id uuid references billing_subscriptions(id)`
- `provider text not null`, `provider_invoice_id text not null`
- `status text not null`
- `currency char(3)`, `amount_due_minor bigint`, `amount_paid_minor bigint`
- `hosted_invoice_url text`, `issued_at timestamptz`, `due_at timestamptz`, `paid_at timestamptz`
- Unique: (`provider`, `provider_invoice_id`).
- Amounts are integer minor units; never use floating-point arithmetic for money.
- Validate hosted URLs against the expected provider and ownership before displaying them.

### 4. `billing_payment_events`
- `id uuid primary key`
- `provider text not null`
- `provider_event_id text not null`
- `event_type text not null`
- `received_at timestamptz not null`
- `processed_at timestamptz`
- `processing_status text not null`
- `payload_digest text not null`
- `failure_code text`
- Unique: (`provider`, `provider_event_id`).
- Prefer a minimal normalized event record and a digest. If raw payload retention is essential, encrypt it, restrict access, define retention, and exclude secrets and payment credentials.

### 5. `billing_audit_events`
- Append-only record of actor/service, workspace, action, target, timestamp, correlation ID, and a minimal redacted change summary.
- No browser UPDATE or DELETE access.
- Avoid copying personal or financial data into audit descriptions.

## Access-control model

1. Enable RLS on every workspace-facing billing table.
2. Authenticated users receive SELECT only, through a verified workspace-membership/ownership relationship. Reuse the project's actual membership model; do not assume a workspace table or membership table exists until inspected.
3. Do not grant anon access.
4. Do not grant authenticated users INSERT, UPDATE, or DELETE on subscriptions, invoices, payment events, customers, or audit records.
5. A backend service writes billing state after validating the authenticated request and provider event.
6. A webhook endpoint verifies the provider signature against the unmodified raw request body before parsing or processing the event.
7. Event processing is idempotent using the unique provider event key. Duplicate deliveries must not duplicate invoices, payments, or entitlement changes.
8. Handle out-of-order events using provider timestamps/versioning and a reconciliation strategy; never blindly overwrite a newer state with an older event.
9. Enforce plan limits and entitlements on the server for every protected operation. Frontend visibility is not authorization.

## Checkout and webhook flow

1. Signed-in user requests a plan change for a workspace.
2. Backend verifies identity, workspace access, account eligibility, and server-side plan catalog.
3. Backend creates a provider-hosted checkout session using server-held credentials and a strict return-URL allowlist.
4. Browser redirects to the provider-hosted checkout. NEXORA never receives raw card data.
5. Provider sends a webhook to the backend.
6. Backend verifies signature, records the unique event, and processes it idempotently.
7. Backend updates subscription/invoice records and recalculates server-side entitlements.
8. Browser return page displays the latest server-confirmed state; it never grants access based on a URL parameter or success redirect alone.

## Required tests before a migration or sandbox launch

- Workspace A cannot read Workspace B's customers, subscriptions, invoices, or audit records.
- Anonymous users cannot read any billing data.
- Authenticated browser clients cannot write billing state directly.
- Forged or invalid webhook signatures are rejected.
- Duplicate event delivery is idempotent.
- Out-of-order events cannot regress subscription state.
- Client-side plan, amount, currency, and workspace tampering are rejected.
- Failed payment does not grant paid entitlements.
- Cancellation, renewal, refund, chargeback, and payment failure follow reviewed lifecycle rules.
- Provider invoice URLs are validated and scoped to the owning workspace.
- Logs and error responses do not expose provider secrets or payment credentials.

## Not approved for implementation yet

This blueprint is not a migration and must not be applied as-is. Before implementation, an authorized adult/business owner must choose the provider and business model, confirm legal/tax/refund/cancellation requirements, and approve the schema. A developer must inspect the actual workspace membership schema, test RLS with separate accounts, and implement a trusted backend. Keep live payment collection disabled until sandbox tests and a separate go-live review are complete.
