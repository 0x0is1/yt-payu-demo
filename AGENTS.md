# Agent Roles & Guidelines

## General Operating Principles
- **Zero Comments in Code**: Strictly do NOT write any comments in code files (`//`, `/* */`, `<!-- -->`, `{/* */}`). Code must be clean, self-explanatory, and comment-free.
- **No One-Sided Borders Rule**: Strictly BANNED. Do NOT use `border-t`, `border-b`, `border-l`, `border-r`, `border-t-4`, `borderTop`, `borderBottom`, `borderLeft`, `borderRight`, etc. All borders must be uniform all-sided borders (`withBorder`, `border`) or `1px` `<Box h={1} bg={neutral.border} />` horizontal divider elements.
- **No Mock Data Rule**: Do NOT show, generate, or rely on mock data or mock fallbacks. All operations must connect to real APIs (Razorpay test APIs with `rzp_test_2xGYyaqTbp0HNw`, OpenStreetMap Nominatim, real database rows).
- **No Other Documentation**: Strictly maintain all operational and architectural rules within `GEMINI.md` and `AGENTS.md`. Do not create README files or supplementary docs outside `./plans/`.
- **Indexed Plans**: All multi-stage planning documents reside in `./plans/` with numerical prefixes.
- **Verification Requirement**: Frontends must be validated visually and programmatically using Playwright (`*.spec.ts`) across desktop and mobile viewports after implementation is complete.
- **Architectural Standards**:
  - Adhere strictly to ACID transaction guarantees, Saga Pattern orchestration with persisted `saga_executions` state & compensating actions, MVC separation of concerns, and SOLID design principles.
  - No `page.tsx` file may exceed 100 lines of code. Split into local route-level components in a local `components/` directory.
  - Global reusable components must be in `components/ui/` based on the FitOS Mantine UI kit (`AppShell`/`Sidebar`, `PageHeader`, `Card`, `Button`, `Badge`, `Stat`, `Table`, `Filters`, `IconButton`, `Modal`, `EmptyState`, `Skeleton`, `ConfirmDialog`, `Notify`) powered by `styles/tokens.ts`.
  - Use React Context API and custom hooks for structured state management.
  - Enforce Zod schema validation across all API boundaries and form inputs.

## Swarm / Subagent Responsibilities

### 1. Backend Engineer (Bun + Elysia :4000)
- Owns `backend/`.
- Writes clean code with zero comments.
- Enforces MVC & SOLID: Models (`db/schema.ts`), Interfaces (`interfaces/`), SRP Repositories (`repositories/`), Gateways (`gateways/`), Services (`services/`), Sagas (`sagas/`), Thin Controllers (`controllers/`).
- Enforces ACID transactions across all order sequences, order mutations, payment claims/confirmations, and saga persistence using Drizzle PostgreSQL transactions.
- Implements Saga Orchestrator (`SagaOrchestrator` + `CreateOrderLinkSaga`, `InitiateRazorpaySaga`, `ClaimManualPaymentSaga`, `FulfillPaymentSaga`, `RetryOrderSaga`) with idempotency and compensating actions (`cancelPaymentLink`), broadcasting WebSocket events post-commit only.
- Configures Elysia REST routes, WebSocket connections (`ws`), Drizzle ORM PostgreSQL (`postgres.js`) database, and migration scripts.
- Implements Razorpay integration using credentials from `D:/codes/fw-flextudy/services/.env.local`. No mock data.
- Implements HMAC-SHA256 webhook signature verification for `payment.captured`.
- Implements Indian GST taxation engine:
  - Intra-state (Customer state == Merchant state "Karnataka"): equal CGST + SGST (18%).
  - Inter-state (Customer state != Merchant state): single IGST (18%).
  - Foreign customer / international: 0% GST (Zero-rated export).
  - Free trial: 0% GST.
  - Razorpay fee calculation (+2% gateway fee).
- Implements dynamic pricing endpoint (`POST /api/orders/:identifierId/calculate-pricing`).
- Implements OpenStreetMap Nominatim reverse-geocoding proxy (`/api/location/resolve-state`) resolving both state and country.
- Supports No Expiry (`expiresAt: null`), program durations (1, 2, 3, 6, 12 months, or Free Trial), UPI and Bank Transfer flows.
- Writes comprehensive unit, Saga, and integration tests (`*.test.ts`) using `bun test`.

### 2. Admin MFE Engineer (Next.js :3000)
- Owns `apps/admin-mfe/`.
- Writes clean code with zero comments.
- Uses `@mantine/core`, `@mantine/hooks`, `@mantine/modals`, `@mantine/notifications`, `@tabler/icons-react`, and `styles/tokens.ts` (`fitos-sandbox` design system).
- Enforces uniform all-sided borders only. No one-sided borders.
- Maintains page length strictly < 100 lines per `page.tsx`, extracting logic into route-level `components/`.
- Uses Context API (`AdminOrdersContext`, `AuthContext`, `WebSocketContext`) and custom hooks (`useAuth`).
- Enforces solid FitOS palette (`neutral`, `semantic`, `roleAccent`, `indigo`), `Inter` font via `next/font/google`, zero gradients, zero emojis, zero duotone wordmarks/icons, and shared `<BrandWordmark />`.
- Ensures all modals, drawers, and tooltips render inline without `document.body` portaling (`withinPortal={false}`).
- Implements responsive `AppShell` (`Sidebar` `248px`/`76px` desktop + `54px` mobile topbar + slide-over `Drawer`), full-bleed split-screen `Login` viewer, `AccountViewer` (`/account`), `OrderDetailView` (`/orders/[id]`), Order Generator (`/`), KPI `StatGrid` + `FilterBar` + desktop `Table` & mobile order cards (`/orders`), and Settings (`/settings`).
- Connects to backend WebSocket (`/ws/admin`) for real-time payment notifications via `Notify`.

### 3. Checkout MFE Engineer (Next.js :3001)
- Owns `apps/checkout-mfe/`.
- Writes clean code with zero comments.
- Uses `@mantine/core`, `@mantine/hooks`, `@mantine/modals`, `@mantine/notifications`, `@tabler/icons-react`, and `styles/tokens.ts`.
- Enforces uniform all-sided borders only. No one-sided borders.
- Maintains page length strictly < 100 lines per `page.tsx`, extracting sub-views into route-level `components/`.
- Uses Context API (`CheckoutContext`, `GeolocationContext`).
- Enforces solid FitOS palette, `Inter` font via `next/font/google`, zero gradients, zero emojis, zero duotone elements, shared `<BrandWordmark />`, and `withinPortal={false}`.
- Implements responsive top navbar, 4-step `Stepper`, sticky `OrderSummarySidebar` (stacking cleanly on mobile), `CustomerPrefillForm`, `LocationGateView` / `LocationBlocked`, `AddressAndForeignView`, accessible button-based `PaymentMethodSelector`, `PaymentVerifyingView`, and printable `PaymentStatusScreen`.

### 4. QA & Verification Specialist (Playwright)
- Writes clean test code with zero comments.
- Writes end-to-end tests in `tests/e2e/*.spec.ts` testing the complete flow across Admin and Checkout MFEs.
- Tests geolocation permission grant and denial scenarios.
- Tests domestic vs foreign customer pricing calculations and payment option filtering (Razorpay only for foreign).
- Verifies visual & responsiveness compliance at desktop (`1280x800`) and mobile (`390x844`): zero horizontal overflow, solid colors, no gradients, no duotone elements, no emojis, no portaling, no one-sided borders, page line limits, zero comments in code files.
- Runs `bun run test:e2e` and verifies results.
