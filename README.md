
# Abrid / Everade — Contractor Operating Hub (Monorepo)

**Owner:** Amazigh Construction LLC (Freestone Builders)  
**Purpose:** Central contractor operations for projects, labor, purchasing controls, expenses, approvals, and integrations.

This monorepo contains:
- **apps/web** – Next.js admin dashboard (Vercel-ready) with API route `pages/api/evaluate.ts` that uses the spend rules engine.
- **apps/mobile** – Expo React Native app for field teams to submit purchase requests and log labor.
- **packages/types** – Shared TypeScript types.
- **packages/rules-engine** – Spend rules engine (TypeScript) with unit tests.
- **packages/integrations** – Provider-neutral integration contracts and registry, with QuickBooks as the first accounting adapter scaffold.
- **packages/action-gateway** – Permissioned action boundary for AI, automations, integrations, web, and mobile workflows.

> 🔒 *Controlled Purchasing*: Vendor/time/project controls, per-purchase & per-period limits, MCC allowlists, receipts, and admin pre-authorization workflows. Everade tracks and controls the operational workflow but does **not** hold or transfer funds; banking, card issuance, customer payment processing, and settlement remain with authorized third-party providers.  
> ⚙️ *Integration-ready:* external accounting, AI, calendar, email, storage, e-signature, expense/card, and supplier platforms connect through adapters rather than being hard-wired into core Everade features.

## Integration architecture

QuickBooks is the priority accounting integration, with manual or automatic invoice synchronization planned first. The architecture is intentionally provider-neutral so Xero, Sage, FreshBooks, Zoho Books, and other accounting systems can be added later without rebuilding invoice/project core logic.

OpenAI/ChatGPT and future AI providers should operate through the action gateway. AI can perform authorized Everade tasks—such as creating/editing estimates, creating invoices, updating projects and schedules, drafting client communications, organizing job data, and researching materials/pricing—only through registered actions with tenant permissions, confirmation rules, and auditing. AI must not receive unrestricted database access.

See:
- `docs/EVERADE_INTEGRATIONS_ROADMAP.md`
- `docs/ARCHITECTURE_REVIEW.md`

## Quick Start

### 1) Install Node + npm
- Node 18+ recommended (`node -v`)

### 2) Install deps
```bash
npm install
```

### 3) Run the web admin (Next.js)
```bash
npm run dev:web
```
Open http://localhost:3000

### 4) Run the mobile app (Expo)
```bash
npm run dev:mobile
```
Follow the Expo CLI instructions.

### 5) Run tests
```bash
npm test
```

## Monorepo layout

```
apps/
  web/            # Next.js admin dashboard
  mobile/         # Expo mobile client
packages/
  types/          # Shared types
  rules-engine/   # Spend rules engine + tests
  integrations/   # External provider contracts/adapters
  action-gateway/ # Authorized actions for AI/automation/UI/integrations
```

## Architectural rules

- Keep Everade domain IDs separate from external provider IDs.
- Put vendor-specific API/SDK logic inside provider adapters.
- Route reusable mutations through application/domain actions rather than page-only handlers.
- Scope connections, actions, credentials, sync jobs, and audit records to the organization/tenant.
- Store OAuth/API credentials only in encrypted server-side secret storage.
- Make external sync retryable and idempotent.
- Keep bookkeeping in the connected accounting platform instead of rebuilding a full ledger in Everade.
- Never make Everade the custodian or processor of customer/company funds.
- Preserve existing features when adding integrations unless a technical change is necessary to expose a clean integration seam.

## Env Vars

Copy `.env.example` → `.env.local` for the web app if needed. Provider credentials and OAuth tokens must remain server-side.

## Deploy

- **Web**: Vercel → select root, set framework to Next.js.
- **Mobile**: Expo → EAS build (later).
- **CI**: GitHub Actions runs `npm ci` and tests on each push.

## License
MIT © 2025 Amazigh Construction LLC

## Deploy
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/idir-alt/abrid)
