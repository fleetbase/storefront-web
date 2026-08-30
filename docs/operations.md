# Operations

Use `GET /api/health` for liveness and configuration readiness. It returns 503 with missing or invalid variable names, never values. Terminate TLS at the edge, enable HSTS there, forward trusted `Host`, `X-Forwarded-Proto`, `X-Forwarded-For`, and a correlation `X-Request-ID`, and restrict which proxies may set forwarding headers.

Run at least two replicas only after configuring a shared rate-limit service. Monitor 5xx rate, Fleetbase latency/timeouts, checkout preparation/capture errors, health status, and isolated plugin warnings. Logs intentionally contain request IDs, status, plugin IDs, and opaque resource IDs only; do not add tokens, codes, addresses, full customers, carts, or orders.

The configured `RATE_LIMIT_REST_URL` receives an authenticated POST body containing `namespace`, `identifier`, `limit`, and `windowMs`, and must atomically return `allowed`, `remaining`, and `resetAt` (Unix milliseconds). Treat service failure as an authentication-service failure; never fail open. Restrict the endpoint to the deployment and rotate `RATE_LIMIT_REST_TOKEN` like any other secret.

Rotate `STOREFRONT_KEY`, analytics webhook credentials, Stripe keys, and the rate-limit token through the deployment secret manager. Restart all replicas after rotation. For rollback, redeploy the prior immutable image and verify health, login, cart restoration, and order lookup. Fleetbase backups and payment-provider recovery are operated separately because this app stores no business database.

During an incident, disable checkout at the edge if payment/order state is uncertain, retain correlation IDs, reconcile Stripe PaymentIntents against Fleetbase checkouts/orders, and avoid retrying capture until authoritative state is known.

Supported browsers are the latest two stable releases of Chrome, Edge, Firefox, and Safari, plus current iOS Safari and Android Chrome. JavaScript and secure cookies are required.
