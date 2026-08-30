# Demo Store Validation

Use this checklist before cutting `v0.1.0`.

## Latest local and hosted evidence (2026-08-30)

- Clean `pnpm install --frozen-lockfile`: passed with pnpm 10.15.1.
- ESLint and TypeScript: passed.
- Vitest: 17 files and 85 tests passed.
- Coverage: 100% statements (2690/2690), branches (900/900), functions (183/183), and lines (2690/2690). `coverage:uncovered` reports no uncovered statements.
- Playwright: 24/24 journeys passed across desktop Chromium and Pixel 7 emulation, including catalog, registration, SMS/password auth, profile editing, cart mutations, delivery cash checkout, cash pickup, order history, session expiry, upstream recovery, safe return paths, and automated accessibility checks.
- Next.js production build: passed cleanly for 31 routes; shared first-load JavaScript is 102 kB and checkout is 114 kB total first load.
- Dependency audit: no known vulnerabilities at `high` severity or above.
- Workflow YAML, Compose configuration, whitespace checks, and a repository credential-pattern scan: passed. The only live-key matches are documented `pk_live_xxx` placeholders.
- The release-candidate container is 247,146,557 bytes and runs as `storefront`. Its configured health endpoint returned 200, missing configuration returned 503 without exposing values, npm/pnpm were absent from the runtime, and Trivy 0.69.3 reported zero HIGH/CRITICAL Alpine or Node findings.
- GitHub PR #1 passed install reproducibility, lint, typecheck, unit tests, exact coverage, production build, desktop/mobile Playwright, Docker smoke, dependency review, CodeQL, and Trivy. Codecov project and patch checks both passed.

Live validation against the localhost Fleetbase API on Storefront `dev-v0.4.20` confirmed store/catalog loading, Fleetbase asset images, effective sale pricing, product detail lookup by public ID, configured variants/addons, cart creation, add-to-cart, cookie persistence, and the correct cart subtotal. The configured `.env.local` Storefront key did not match a current local database store, so validation used a process-only local key without changing or exposing the file.

This evidence validates the repository-owned implementation, but it does not authorize a release. A deployable demo environment with customer credentials, a real Stripe test-mode payment, and the manual accessibility checks below remain external release gates.

## Remaining parity and product validation

The v0.1 web scope is intentionally smaller than `storefront-app`. Before broadening the release claim, separately implement and validate localization/locale selection, product structured data and richer store SEO, cart-expiry and concurrent-mutation recovery, address mutation and guest address entry, quote expiry, detailed receipts/status timelines, live SocketCluster tracking, QPay/PayPal, and the complete marketplace/multi-merchant flow. Marketplace remains disabled until that full contract is supported.

Automated axe checks passed, but WCAG 2.2 AA still requires a manual keyboard, focus, screen-reader, contrast, and reduced-motion review. Lighthouse measurements and the separately configured live/demo Fleetbase integration suite have not been run. These are release gates, not implied successes.

## Storefront Data

- Store name, description, logo, backdrop, currency, and network/store mode load.
- Confirm a single-store key is used. Marketplace/network mode is disabled in v0.1.

## Catalog

- Product listing loads.
- Product detail loads by the API public ID, and cards, canonical metadata, and sitemap entries use that same ID.
- Images render from allowed hosts.
- Categories, filters, sorting, and pagination pass through to the Storefront API.
- Variants and addons can be selected and priced.

## Customer

- Password login sets a session.
- SMS request and verify set a session.
- Logout clears the session.
- Account creation code request and account creation set a session.
- `/login`, `/login/sms`, and `/register` stay focused on one auth flow each.
- Orders list loads for an authenticated customer.
- Order detail and tracking pages load when the API exposes the order.
- Saved places load in the account Addresses tab when the API exposes them.
- Profile updates require the authenticated customer's token and refresh the local profile cookies.

## Cart and Checkout

- Cart is created and persisted with the `cart_id` cookie.
- Add, update quantity, remove item, and empty-state flows work.
- Pickup checkout prepares and captures an order with a supported gateway.
- Delivery checkout fetches a service quote before capture.
- Stripe confirmation works with test keys.

Record API mismatches as frontend fixes or upstream Storefront API issues.

## Mandatory automated evidence

Run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:coverage`, `pnpm coverage:uncovered`, `pnpm test:e2e`, `pnpm build`, and `pnpm verify`. Coverage must be exactly 100% for statements, branches, functions, and lines. Build and run the Docker image, confirm its configured user is `storefront`, check `/api/health` returns 200 with valid HTTPS configuration and 503 without it, then run the Trivy high/critical scan.

## Resolved upstream release blockers

Storefront API `dev-v0.4.20` includes the required backend fixes:

- PR #92 serializes capture with an atomic lock and returns the authoritative existing order or a retryable `409` during an in-progress capture.
- PR #93 permits cash pickup without a delivery quote; Storefront Web now exercises that path in unit and browser tests.
- PR #94 requires `Customer-Token` ownership for customer updates; Storefront Web now exposes authenticated profile editing through a validated same-origin route.
- PR #95 links Stripe's PaymentIntent to the checkout, retrieves it server-side, and verifies status, amount, received amount, currency, customer, and live/test mode before order creation.

The corresponding public request/authentication and checkout outcome changes are proposed in `fleetbase/postman` PR #54.
