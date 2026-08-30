# Everade Architecture Review — Integration Readiness

Reviewed against the current monorepo structure on the `main` branch.

## Current strengths

- Monorepo workspaces already separate web, mobile, shared types, and the spend rules engine.
- Shared-package structure is suitable for provider-neutral integration contracts and reusable domain actions.
- Existing spend-control logic is already isolated in a rules package rather than embedded only in UI code.

## Integration risks found

### 1. API behavior is currently page/API-route centric

The current MVP exposes server behavior through `apps/web/pages/api/evaluate.ts`. This is acceptable for the MVP, but future estimate, invoice, project, schedule, and AI mutations should not be implemented only inside Next.js route files.

**Required direction:** put reusable business operations behind domain/application actions. UI routes, mobile clients, AI, webhooks, and integrations should all call the same action layer.

### 2. No provider abstraction existed

Without an adapter boundary, adding QuickBooks first could cause invoice/domain code to depend directly on Intuit-specific objects and make Xero/Sage/FreshBooks/Zoho harder later.

**Mitigation added:** `@abrid/integrations` defines provider-neutral connections, capabilities, accounting invoice contracts, expense/card contracts, and a provider registry.

### 3. AI needs a controlled execution boundary

Direct database/tool access from an AI layer would create authorization, audit, and future-provider problems.

**Mitigation added:** `@abrid/action-gateway` provides action registration, per-action permission checks, optional confirmation requirements, source tracking, and audit hooks. OpenAI/ChatGPT should call this gateway rather than raw database operations.

### 4. Payment scope must be kept separate from operational tracking

The existing README language says "Controlled Payments," while the desired product boundary is that Everade controls purchasing policy/workflows but does not hold or transfer funds itself.

**Required clarification:** keep rules, approvals, receipts, job coding, and external transaction references in Everade; leave money movement, payment settlement, card issuance, and banking custody to third-party providers.

## Architecture decisions to preserve from now on

1. **Canonical Everade IDs first.** Store QuickBooks/Xero/etc. identifiers as external mappings, never as primary domain IDs.
2. **Provider adapters.** All third-party SDK/API details remain inside provider adapters.
3. **Application/domain actions.** Mutating business workflows should be callable independently of web/mobile UI.
4. **Permissioned action execution.** AI and automations use the same authorization model as users, with explicit confirmation policies for sensitive actions.
5. **Tenant isolation.** All connections, actions, tokens, mappings, sync jobs, and audit records are organization-scoped.
6. **Async-safe synchronization.** External writes should support idempotency keys, retries, status tracking, and dead-letter/error handling.
7. **Webhook normalization.** Provider webhooks should be verified, normalized, and routed into internal events/actions rather than changing domain state ad hoc.
8. **Secret isolation.** OAuth tokens/API credentials belong in encrypted server-side secret storage; never expose them to mobile/web clients or AI prompts.
9. **Capability detection.** UI and automation logic should ask what a provider supports rather than assume every accounting/calendar/storage provider has identical features.
10. **Auditability.** External syncs and AI-triggered mutations should have actor/source/request IDs and durable logs.

## Recommended next implementation work

- Introduce a reusable application-service/action package for estimates, invoices, projects, schedules, expenses, and communications as those modules mature.
- Implement QuickBooks as the first `AccountingProvider` adapter.
- Add connection persistence, OAuth/token refresh, external-object mapping, sync job status, and webhook event persistence.
- Route invoice creation/sync through application actions so both UI and AI use the same workflow.
- Add confirmation policy examples for high-impact actions such as sending an invoice, deleting records, changing financial totals, or sending client communications.

## Conclusion

The current monorepo is not structurally blocking future integrations. The main architectural gap was the absence of explicit provider and action boundaries. Those seams have now been introduced early, before QuickBooks/OpenAI/vendor-specific code is added, which avoids coupling the core product to any single accounting, AI, calendar, storage, payment, or supplier platform.
