# Changelog

## 0.1.0 - Unreleased

- Prepared Fleetbase Storefront Web for public AGPL release.
- Added self-hosting documentation and Docker packaging.
- Added health checks, secure cookie defaults, constrained image host configuration, and plugin hook tests.
- Added a stores page, cart quantity updates, SMS sign-in UI, logout route, and example promo banner plugin.
- Added session awareness, order detail/tracking pages, catalog filters, category/store pages, plugin/theme/deployment docs, and security headers.
- Refactored customer authentication into dedicated login, SMS login, registration, and account dashboard surfaces.
- Corrected backend authentication and SMS contracts, validated runtime API payloads, and added stale-session clearing, rate limits, body limits, and safe redirects.
- Added customer-facing delivery selectors and Stripe Payment Element confirmation.
- Added 100% coverage gates, Codecov, Playwright, CodeQL, dependency review, Docker security checks, and Fleetbase `dev-v*` release workflows.
- Disabled incomplete marketplace mode for the single-store v0.1 scope and documented upstream checkout blockers.
- Enabled authenticated profile editing and cash pickup after the Storefront API added token-owner authorization and quote-free cash pickup support.
- Verified Stripe capture against the checkout-owned PaymentIntent and documented idempotent concurrent capture behavior.
- Corrected Fleetbase asset image allowlisting, sale-price selection, and canonical product links to use API-resolvable public IDs.
