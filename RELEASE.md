# v0.1.0

Initial production-readiness release of Fleetbase Storefront Web, focused on a secure single-store customer journey.

- Adds contract-validated Fleetbase authentication, catalog, cart, checkout, saved-place, gateway, and order requests.
- Adds password, SMS, and registration flows with server-validated sessions, safe redirects, rate limits, secure cookies, and bounded request bodies.
- Adds customer-facing delivery location controls and Stripe Payment Element checkout.
- Adds cash pickup and authenticated customer profile editing against the hardened Storefront API contracts.
- Adds isolated plugin hooks and privacy-safe analytics events.
- Adds 100% coverage enforcement, Playwright accessibility/journey tests, Codecov, CodeQL, dependency review, Docker smoke/Trivy, and Fleetbase `dev-v*` release automation.
- Marketplace mode remains disabled for this single-store release.

The Storefront API capture, Stripe verification, cash pickup, and customer-ownership blockers are resolved on `dev-v0.4.20`. Do not tag this release until every remaining gate in `docs/validation.md` passes.
