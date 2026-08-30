# Everade Integration Roadmap

Status: active architectural requirement. These items extend the existing product; they do not replace or redesign completed Everade features unless a technical change is required for compatibility.

## Product boundary

Everade is the contractor's central operating hub for jobs, estimating, invoicing workflows, scheduling, labor, expenses, documents, communications, approvals, and automation.

Everade should **not** become the system that holds or transfers customer or company money. Accounting, payment processing, banking, and card issuance remain with specialized third-party providers. Everade stores the operational links, statuses, job associations, receipts, approvals, and sync metadata needed to coordinate those systems.

## 1. Modular integration framework — foundation now

Use `@abrid/integrations` as the provider-neutral adapter boundary.

Requirements:
- Core Everade business logic must not depend directly on a QuickBooks-, Xero-, Google-, OpenAI-, or other vendor-specific SDK.
- Each external platform implements a provider adapter behind common contracts.
- Connections are organization-scoped and user-authorized.
- Store provider IDs, external object IDs, sync state, scopes, connection status, and timestamps separately from Everade's core records.
- Support OAuth/token refresh and webhook processing per provider without leaking provider-specific concepts into project/estimate/invoice core models.
- Design sync jobs to be retryable and idempotent.
- Keep an integration event/audit log.

## 2. QuickBooks — priority accounting integration

QuickBooks is the first accounting implementation.

Required capabilities:
- Connect a user's authorized QuickBooks company/account.
- Create an invoice in Everade and push/sync it to QuickBooks.
- Preserve Everade invoice ID <-> QuickBooks invoice ID mapping.
- Support `MANUAL` and `AUTOMATIC` sync modes per organization.
- Allow retry/resync and surface sync errors without corrupting the Everade invoice.
- Pull relevant invoice status/balance/payment status when permitted by the QuickBooks API.
- Do not collect or settle the customer's payment inside Everade; QuickBooks or another authorized processor handles payment.
- Keep bookkeeping/accounting primarily in QuickBooks rather than duplicating a general ledger inside Everade.

Implementation note: create a QuickBooks adapter implementing `AccountingProvider`; do not put Intuit API calls directly in page components or project/invoice domain code.

## 3. Future accounting providers

The same `AccountingProvider` contract must permit later adapters for:
- Xero
- Sage
- FreshBooks
- Zoho Books
- other accounting systems

Provider-specific differences should stay inside each adapter. Extend the common contract only for capabilities that are truly cross-provider.

## 4. OpenAI / ChatGPT integration

AI is an operating interface, not only a chat window.

Use `@abrid/action-gateway` as the safe execution boundary. AI integrations may discover and call approved Everade actions but should never receive unrestricted database or server access.

Target actions include:
- create/edit estimates
- create invoices and request accounting sync
- update projects
- create/update schedule items
- organize job notes and project information
- draft client communications
- research materials and current pricing where permitted
- associate receipts/expenses with jobs and employees
- other administrative workflows as explicit Everade actions are added

Safety/control requirements:
- organization-scoped authorization
- user identity and role/permission checks
- explicit action-specific permissions
- confirmation for sensitive/high-impact actions
- audit record of action, actor, source, authorization result, and request ID
- idempotency/replay protection for mutations
- validate all action inputs server-side
- AI receives only the minimum data needed for the task

Where supported, users should be able to connect their own authorized AI/account credentials or provider connection rather than forcing Everade to unnecessarily own their AI usage. Keep the AI layer provider-neutral enough to support additional model providers later.

## 5. Expense / corporate-card integrations

Explore integrations with third-party business card and expense platforms where managers can control employee purchasing.

Everade's role:
- associate card/user/employee to jobs
- track purchase request and approval context
- ingest transactions where authorized
- attach receipts
- classify/tag expenses to project/cost code
- expose policy/approval status and operational reporting

Third-party platform's role:
- hold funds
- issue cards
- authorize/settle transactions
- perform banking/money movement

Use `ExpenseCardProvider` or future provider-specific capability extensions behind `@abrid/integrations`.

## 6. Calendar, communication, storage, e-signature

Architecture must remain open for adapters including:
- Google Calendar
- Outlook / Microsoft Calendar
- Gmail / email
- Outlook mail
- Google Drive
- OneDrive
- Dropbox
- DocuSign / e-signature providers

Do not embed these vendor APIs directly in scheduling, messaging, document, or signature UI components. Call service/domain actions that can route to configured providers.

## 7. Supplier and material integrations

Preferred order:
1. direct supplier/manufacturer API when available and permitted;
2. supported data feeds/partner integrations;
3. AI/web-assisted material research and current-pricing lookup where permitted.

Store source, retrieval time, SKU/product identifiers, and confidence/availability metadata so researched pricing is not confused with a guaranteed supplier quote.

## 8. Existing features are preserved

These integration requirements are additive. Existing Everade/Abrid capabilities and completed workflows remain intact, including current purchase controls, rules, project/labor tracking, mobile workflows, and web admin behavior. Changes should be made only when required to expose clean domain actions or provider-neutral integration seams.

## Delivery sequence

1. Integration contracts and registry — foundation.
2. Permissioned action gateway — foundation for AI and automation.
3. Refactor new mutations to go through reusable domain actions rather than UI-only handlers.
4. QuickBooks OAuth/connection storage and invoice adapter.
5. Manual invoice sync.
6. Automatic/retryable invoice sync + webhooks/status updates.
7. OpenAI connector that can discover/call allowed action definitions.
8. Expense/card provider pilot.
9. Calendar/email/storage/e-sign adapters.
10. Additional accounting providers and supplier integrations.

## Non-negotiable architecture rules

- No vendor SDK in core domain models.
- No AI direct database writes.
- No provider-specific external IDs used as Everade primary IDs.
- No payment/card/bank balance custody by Everade.
- No silent high-impact AI mutations; permission and confirmation policy applies.
- No replacement of existing completed features simply to introduce integrations.
