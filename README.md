# Fleetbase Storefront Web

[![CI](https://github.com/fleetbase/storefront-web/actions/workflows/ci.yml/badge.svg)](https://github.com/fleetbase/storefront-web/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/fleetbase/storefront-web/branch/main/graph/badge.svg)](https://codecov.io/gh/fleetbase/storefront-web)
[![License: AGPL-3.0-only](https://img.shields.io/badge/license-AGPL--3.0--only-blue.svg)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)](https://nextjs.org/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED.svg)](./Dockerfile)

Fleetbase Storefront Web is an open-source, self-hostable commerce frontend powered by the Fleetbase Storefront API. Fleetbase Console remains the back office for catalog, stores, networks, payments, orders, and operations; this project provides the public storefront that customers browse, customize, and checkout through.

Think of it as a themeable storefront layer for businesses that want Shopify-like launch speed while keeping Fleetbase as the headless commerce and logistics system of record.

## What It Includes

- Next.js App Router storefront with catalog, search, product detail pages, cart, checkout, account login, order history, sitemap, and robots routes.
- Server-side Fleetbase API proxy so `STOREFRONT_KEY` stays private.
- Delivery and pickup selection with Fleetbase store locations, saved places, service quotes, and cash pickup.
- Stripe Payment Element checkout; only gateways with complete browser support are shown.
- Authenticated customer profile editing with token-owner enforcement in the Storefront API.
- Theme tokens and presets for brand customization.
- Build-time plugin slots, client providers, and checkout/order hooks.
- Docker and Compose examples for self-hosted deployments.
- AGPL-3.0-only license for open-source network software use.

## Architecture

Fleetbase Storefront Web does not include an admin dashboard. The split is intentional:

- **Fleetbase Console:** manage products, stores, networks, customers, gateways, service quotes, fulfillment, and orders.
- **Fleetbase Storefront API:** headless API boundary used by this app.
- **Storefront Web:** public storefront, theming, plugin slots, checkout UX, SEO, and deployment surface.

The app calls Fleetbase from server-side route handlers in `app/api/storefront/*`. Browser code talks to local API routes, not directly to Fleetbase with the Storefront key.

## Quick Start

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Required configuration:

```bash
FLEETBASE_HOST=https://api.fleetbase.io
STOREFRONT_KEY=store_xxx
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

For Stripe checkout, also set:

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
```

Open `http://localhost:3000`.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `FLEETBASE_HOST` | Yes | Fleetbase API host. Defaults to `https://api.fleetbase.io` when omitted in local development paths. |
| `STOREFRONT_KEY` | Yes | Fleetbase Storefront key for a store or network. Never expose this to the browser. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public storefront URL used for metadata and sitemap; HTTPS is required in production. |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | No | Default page locale. Defaults to `en`. |
| `NEXT_PUBLIC_DEFAULT_THEME` | No | Theme preset from `lib/theme`. Defaults to `default`. |
| `NEXT_PUBLIC_IMAGE_HOSTS` | Recommended | Comma-separated image host allowlist for Next Image. Include your Fleetbase asset/CDN hosts. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | If using Stripe | Stripe publishable key used by browser checkout confirmation. |
| `NEXT_PUBLIC_PROMO_BANNER` | No | Example plugin banner text rendered above the header. |
| `NEXT_PUBLIC_CHECKOUT_MESSAGE` | No | Example plugin message rendered in checkout. |
| `STOREFRONT_ANALYTICS_WEBHOOK_URL` | No | Server-side webhook URL for the analytics plugin. |
| `RATE_LIMIT_REST_URL` / `RATE_LIMIT_REST_TOKEN` | Production scaling | Shared rate-limit service endpoint and bearer token. Required for multiple replicas. |

## Self Hosting

Build and run with Docker:

```bash
docker build \
  --build-arg NEXT_PUBLIC_SITE_URL=https://store.example.com \
  --build-arg NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx \
  -t fleetbase/storefront-web .
docker run --env-file .env.local -p 3000:3000 fleetbase/storefront-web
```

Or use the example Compose file:

```bash
cp .env.example .env.local
docker compose --env-file .env.local -f docker-compose.example.yml up --build
```

Next.js compiles every `NEXT_PUBLIC_*` setting into the browser bundle. Docker builds must therefore receive those public values as build arguments; changing them requires rebuilding the image. `STOREFRONT_KEY`, rate-limit credentials, and analytics credentials are secrets and must only be supplied at runtime.

Health checks are available at:

```text
/api/health
```

The health route validates required server-side settings and reports missing variables without exposing secrets.

More deployment notes are available in [docs/deployment.md](./docs/deployment.md).

## Themes

Theme presets live in `lib/theme/index.ts`. The selected theme comes from `NEXT_PUBLIC_DEFAULT_THEME` and is converted into CSS custom properties on the root layout.

Current presets:

- `default`
- `marketplace`
- `restaurant`

Add a new theme by adding a preset to `themes`, then set `NEXT_PUBLIC_DEFAULT_THEME` to its key.

## Plugins

Plugins are build-time TypeScript modules registered in `storefront.config.ts`. Runtime installation of arbitrary third-party code is intentionally out of scope for v0.1.

Plugins can provide:

- UI slot components.
- Client providers.
- Server hooks around checkout capture and order placement.

Current slots:

- `Header.before`
- `Header.after`
- `ProductCard.badges`
- `ProductDetail.afterOptions`
- `Cart.summary`
- `Checkout.paymentMethods`
- `OrderDetail.afterStatus`
- `Footer.columns`

Current server hooks:

- `beforeFleetbaseRequest(request)`
- `afterFleetbaseResponse(response)`
- `beforeCheckoutCapture(payload)`
- `afterOrderPlaced(order)`

The included `promo-banner` plugin is a small example of a UI slot plugin controlled by environment configuration.

See [docs/plugins.md](./docs/plugins.md) and [docs/themes.md](./docs/themes.md) for extension and branding guides.

## Fleetbase Setup

Use [docs/fleetbase-setup.md](./docs/fleetbase-setup.md) to connect a Fleetbase Storefront key, prepare products, enable payments, and run the launch checklist.

## Release Checklist

Use [docs/validation.md](./docs/validation.md) for release evidence and [docs/releasing.md](./docs/releasing.md) for the Fleetbase `dev-v*` process.

## Development

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm test:e2e
pnpm build
```

Run the full verification chain:

```bash
pnpm verify
```

## Release scope

v0.1 is single-store only. Marketplace/network ordering is deliberately disabled until merchant/location-aware carts, multi-origin quoting, and multi-merchant checkout are complete. QPay, PayPal, live tracking, password reset, address mutation, account deletion, and saved payment management are also excluded. See [docs/architecture.md](./docs/architecture.md) and the remaining validation gates in [docs/validation.md](./docs/validation.md).

## License

Fleetbase Storefront Web is released under the GNU Affero General Public License v3.0 only. See [LICENSE](./LICENSE).
