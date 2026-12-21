# SS POS App: Project Overview

## Purpose

A responsive point-of-sale application for small retail and wholesale operations. It brings checkout, customer accounts, sales history, and catalog administration into one Next.js application. The current product is an experimental POS; stock control and multi-location operations remain future work.

## Current Functionality

- **Authentication and roles:** email/password registration and sign-in using Better Auth; admin, manager, and cashier role model with server-side authorization for protected operations. Public signups are assigned cashier access; `/register/admin-registration-form` creates or promotes only the configured initial admin, and admins can update team roles from the dashboard.
- **Catalog administration:** manage products, brands, categories, and subcategories; maintain retail, wholesale, and delivery-wholesale prices; upload product and category imagery.
- **Sales workspace:** search the catalog, select customers, use pricing tiers, edit a cart, save drafts, and complete sales with payment method and amount-paid details.
- **Invoices and sales history:** unique invoice numbering, searchable/filterable history, sale detail, and receipt views/printing.
- **Customer accounts:** manage customer records, review account activity, track credit balances, and record full or partial credit payments.
- **Returns and exchanges:** record partial returns, same-item or different-item exchanges, cash adjustments, reasons, and notes against completed sales.
- **Dashboard and administration:** operational dashboard and protected admin/catalog screens.
- **Responsive interface:** shared Next.js App Router application with mobile-oriented checkout and broader desktop administration.

## Not Yet Implemented

- **Inventory control:** stock counts and movements, purchase orders, suppliers, receiving, adjustments, and low-stock alerts. Current returns do not change stock.
- **Persistent cloud data and media:** Vercel smoke-test storage is temporary; the app currently uses local SQLite and filesystem image uploads.
- **Advanced operations:** multi-warehouse or branch support, barcode-scanner workflow, richer staff activity reporting, offline synchronization, and automated cloud backups.
- **Payment processing:** payment methods are recorded for operational history; the app does not process card, UPI, or other payments through a payment gateway.

## Architecture

| Area | Implementation |
| --- | --- |
| Web application and API | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4 and application CSS variables |
| Authentication | Better Auth with Drizzle adapter |
| Data access | Drizzle ORM and SQLite via `better-sqlite3` |
| Schema changes | Ordered SQL migrations in `drizzle/` |
| Client state and fetching | Zustand and TanStack Query |
| Uploaded images | `storage/product-images/` on local disk |
| Runtime | Node.js 22.x |

Major code areas: `app/` contains pages and API route handlers; `components/` contains shared UI and feature workspaces; `db/` defines the schema and connection; `lib/` contains auth, guards, validation, and domain helpers; `drizzle/` contains SQL migrations; and `storage/plan.md` records the longer product plan.

## Roadmap

1. **Phase 1: POS foundation (current):** catalog and customer management, retail/wholesale checkout, drafts, invoices, credit accounts, returns, roles, and responsive workflows. Finish validation, deployment smoke testing, and operational documentation.
2. **Phase 2: Inventory management:** stock ledger, purchasing, suppliers, goods receiving, adjustments, counts, low-stock alerts, and inventory reports.
3. **Phase 3: Business expansion:** advanced reporting, multiple warehouses or branches, barcode workflows, staff activity reporting, and improved offline synchronization.

The feature list above describes implemented screens and flows, not a claim that the system is production-ready for financial operations. Inventory and payment settlement controls need to be designed and tested before operational rollout.

## Deployment and Test Readiness

- `npm run build` runs the production Next.js build and TypeScript validation; `npm run lint` runs ESLint.
- Local development uses `storage/database/pos.sqlite`; apply local schema changes with `npm run db:migrate`.
- On Vercel, app functions use an ephemeral SQLite file under `/tmp` and apply the bundled migrations when their database module initializes. Function instances do not share that file, and it can be discarded between invocations/deployments.
- Image uploads use local filesystem storage and are not durable on Vercel. Use hosted persistent database and object storage before entering real business data.
- Set `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, a unique `BETTER_AUTH_SECRET`, and the deployment's `BETTER_AUTH_URL` in Vercel Preview environment settings. Keep credentials out of committed files. `.env.test` is a safe variable-name/value reference only; Vercel does not read it directly.
- No automated unit or end-to-end test suite is currently configured. Build and lint passing are useful gates, but do not replace workflow, authorization, migration, and persistence tests.