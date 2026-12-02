# Stage 11: FitOS Design System Copy, Responsive Paylink UI & Backend ACID/Saga/SOLID/MVC Overhaul

## 1. Objective
1. Copy the exact UI library (`@mantine/core`, `@mantine/hooks`, `@mantine/modals`, `@mantine/notifications`, `@tabler/icons-react`), design tokens (`tokens.ts`), global styles (`globals.css`), reusable `components/ui/*` kit, `Sidebar`/`AppShell` & mobile topbar/drawer, split-screen `Login` viewer, `ClientDetailView`-style **Account Viewer** and **Order Detail Viewer**, and all UI/accessibility/responsiveness rules from `../fitos-sandbox` into `apps/admin-mfe` and `apps/checkout-mfe`.
2. Refactor `backend/` to strictly enforce **ACID** transactions, **Saga Pattern** orchestration with persisted state & compensation (`saga_executions`), **SOLID** interfaces/dependency inversion, and clean **MVC** layering.

## 2. Frontend UI & Design System Scope
- **Packages**: `@mantine/core`, `@mantine/hooks`, `@mantine/modals`, `@mantine/notifications`, `@tabler/icons-react`.
- **Design Tokens (`styles/tokens.ts`)**: `neutral` (`#f7f7f8`, `#ffffff`, `#e2e8f0`, `#0f172a`, `#1e293b`, `#334155`), `semantic` (`#16a34a`, `#dc2626`, `#d97706`, `#2563eb`), `roleAccent` (`admin: #0f172a`, `trainer: #0f766e`, `sales: #b45309`), `indigo`/`teal`/`amber`/`gray` palettes, `spacing`, `radius`, `shadows`, and Mantine `createTheme`.
- **Reusable UI Kit (`components/ui/`)**: `Badge`, `Button`, `Card`, `ConfirmDialog`, `EmptyState`, `Filters`, `IconButton`, `Modal` (`withinPortal={false}`), `Notify`, `PageHeader`, `Sidebar` (`AppShell`), `Skeleton`/`LoadingScreen`, `Stat`/`StatGrid`, `Table`, plus shared `components/BrandWordmark.tsx`.
- **Admin MFE (`apps/admin-mfe`)**:
  - `AppShell` (`Sidebar.tsx`) with collapsible desktop sidebar (`248px`/`76px`) + `54px` mobile topbar + inline `280px` `Drawer`, live WebSocket indicator, and logout confirmation.
  - Full-bleed responsive split-screen `Login` (`app/login/components/LoginForm.tsx`).
  - `AccountViewer` (`app/account/page.tsx`) & `OrderDetailView` (`app/orders/[id]/page.tsx`) modeled on `fitos-sandbox/app/components/clientDetail/ClientDetailView.tsx`.
  - Upgraded Link Generator (`/`), Requests KPI `StatGrid` + `FilterBar` + responsive Table/Mobile Cards (`/orders`), and Settings (`/settings`).
- **Checkout MFE (`apps/checkout-mfe`)**:
  - Mantine header with `<BrandWordmark />`, Order badge, SSL trust pill, 4-step `Stepper`, responsive 12-column desktop / stacked mobile summary + active step flow, accessible button-based payment method cards, and `@media print` receipt.
- **Rules Copied from `fitos-sandbox`**:
  - `Inter` loaded via `next/font/google`; pinch-zoom enabled; `>= 44px` touch targets; `#0f172a`/`#1e293b`/`#334155` high-contrast text; explicit `htmlFor`; no clickable `<div>`s; `inputMode="decimal" | "numeric" | "tel"`; zero horizontal overflow; non-ellipsized badges; CSP & security headers in `next.config.ts`; zero comments, zero one-sided borders, `page.tsx <= 100` lines, zero portaling (`withinPortal={false}`).

## 3. Backend ACID, Saga, SOLID & MVC Scope
- **Database (`db/schema.ts`, `db/migrate.ts`)**:
  - `order_sequences` for atomic `ORD-XXXX` generation inside `db.transaction`.
  - `saga_executions` for persisted Saga step state, idempotency keys, and compensation audit logs.
- **Repositories (`src/repositories/`)**: Separate SRP repositories (`OrderRepository`, `PaymentAttemptRepository`, `SagaRepository`, `SettingsRepository`) accepting shared `Tx` handles.
- **SOLID Gateways & Services (`src/interfaces/`, `src/gateways/`, `src/services/`)**: `IPaymentGateway` (`RazorpayGateway` with `cancelPaymentLink` compensation), `IGeocodingProvider`, `INotificationBroadcaster`, `TaxEngineService`, `OrderService`, `CheckoutService`, `SettingsService`, `AuthService`.
- **Sagas (`src/sagas/`)**: `SagaOrchestrator`, `CreateOrderLinkSaga`, `InitiateRazorpaySaga`, `ClaimManualPaymentSaga`, `FulfillPaymentSaga`, `RetryOrderSaga`.
- **Thin Controllers (`src/controllers/`)**: Zod validation + delegation to Services/Sagas + HTTP response mapping only.

## 4. Verification
- **Status**: Finalized
- `cd backend && bun test` (`40 pass, 0 fail` across 6 files)
- `cd apps/admin-mfe && bun run build` (exit 0)
- `cd apps/checkout-mfe && bun run build` (exit 0)
- `bun run test:e2e` (`14 passed` across Playwright Chromium E2E and desktop `1280x800` / mobile `390x844` responsiveness & static audits)
