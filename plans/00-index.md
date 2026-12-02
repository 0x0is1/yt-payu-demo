# Multi-Stage Project Plan: Index & Roadmap

This project implements a distributed payment generation and checkout architecture adhering to ACID, MVC, and SOLID principles.

## Stages Overview

| Stage | Document | Scope | Status |
|---|---|---|---|
| **Stage 0** | [00-index.md](./00-index.md) | Multi-stage roadmap, principles, and directory indexing | Finalized |
| **Stage 1** | [01-architecture-and-db.md](./01-architecture-and-db.md) | Data layer, ACID transactions, SQLite + Drizzle schema, Tax & GST Engine | Finalized |
| **Stage 2** | [02-backend-elysia.md](./02-backend-elysia.md) | Elysia REST + WebSocket gateway, MVC structure, Razorpay & Webhook handlers, `*.test.ts` | Finalized |
| **Stage 3** | [03-admin-mfe.md](./03-admin-mfe.md) | Admin MFE (:3000), Order ID generator, Dashboard, Manual UPI confirmation modal | Finalized |
| **Stage 4** | [04-checkout-mfe.md](./04-checkout-mfe.md) | Checkout MFE (:3001), Geolocation gate, State resolution, Dual payment options (Razorpay & UPI) | Finalized |
| **Stage 5** | [05-testing-and-verification.md](./05-testing-and-verification.md) | Playwright E2E suites (`*.spec.ts`), visual inspection, zero portaling & zero gradient audits | Finalized |
| **Stage 6** | [06-postgres-and-flow-revamp.md](./06-postgres-and-flow-revamp.md) | PostgreSQL migration, admin duration & no-expiry, member location capture, Indian UPI + Bank, International Razorpay | Finalized |
| **Stage 7** | [07-yourtrainer-audit-plan.md](../yourtrainer-audit/reports/07-yourtrainer-audit-plan.md) | Harsh technical & design audit plan of yourtrainer.in (mobile, AI slop, design system absence, emoji/SVG chaos, Careers funnel, service pages, 133 routes) | Finalized |
| **Stage 8** | [08-yourtrainer-audit-report.md](../yourtrainer-audit/reports/08-yourtrainer-audit-report.md) | Comprehensive audit execution report with 51 captured artifacts, mobile screenshots, and prioritized remediation roadmap | Finalized |
| **Stage 9** | [09-api-and-database-security-audit.md](../yourtrainer-audit/reports/09-api-and-database-security-audit.md) | Comprehensive API mapping, Supabase PostgREST audit, database write permission analysis, and remediation architecture | Finalized |
| **Stage 10** | [YOURTRAINER_DESIGN_AUDIT_REPORT.md](../yourtrainer-audit/reports/YOURTRAINER_DESIGN_AUDIT_REPORT.md)<br>[YOURTRAINER_SECURITY_AUDIT_REPORT.md](../yourtrainer-audit/reports/YOURTRAINER_SECURITY_AUDIT_REPORT.md) | Merged standalone Design & Mobile UX Audit and Application Security & API Architecture Audit with production PDFs | Finalized |
| **Stage 11** | [11-fitos-design-system-and-saga-overhaul.md](./11-fitos-design-system-and-saga-overhaul.md) | FitOS Mantine/Tabler UI library & design system copy, responsive paylink UI (Sidebar, Login, Account & Order Viewers, Checkout), and Backend ACID, Saga, SOLID & MVC overhaul | Finalized |

## Core Principles Checklist
- [x] **Zero Comments in Code**: Strictly no comments in any code files.
- [x] **ACID**: All database mutations executed within `db.transaction()` blocks.
- [x] **MVC**: Explicit separation of Models (`db/schema.ts`), Views (API DTOs / JSON), Controllers (`controllers/`), and Services (`services/`).
- [x] **SOLID**: High cohesion, interface decoupling, dedicated single-purpose classes/functions.
- [x] **Schema Validation**: Comprehensive Zod validation on all requests, forms, and DTOs.
- [x] **Component Hierarchy**: Global shadcn design system kit in `components/ui/`, route-specific subcomponents in route `components/`.
- [x] **Code Length Restriction**: Strictly no `page.tsx` exceeding 100 lines of code.
- [x] **UI Guardrails**: Solid golden & orangish palette only; no gradients, no emojis, no duotone text/icons, no portaling.
- [x] **Documentation Guardrail**: Strict enforcement: rules in `GEMINI.md` and `AGENTS.md` only; plans in `./plans/` only. No other docs.
