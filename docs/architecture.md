# Architecture

Browsers call only same-origin Next.js routes. Those server routes add the server-only `STOREFRONT_KEY`, and add `Customer-Token` only for authenticated customer operations. Fleetbase remains the system of record for catalog, carts, customers, quotes, checkout, payments, and orders.

The release target is stateless horizontal scaling. Cart and customer state use opaque HttpOnly cookies; business state stays in Fleetbase. Authentication rate limiting uses an in-memory fallback for local/single-instance use and requires a shared rate-limit service in multi-replica production.

Plugins are compiled with the application. UI slots and client providers are browser-safe. Fleetbase request/response hooks, checkout capture hooks, and order webhooks run on the server. Plugin IDs must be unique. Pre-capture failures are critical; post-order failures are isolated and reported without converting a completed order into a failed checkout.

## v0.1 boundaries

v0.1 supports a single Storefront store. Authenticated profile editing, delivery checkout, cash delivery, cash pickup, and Stripe checkout are supported. Network marketplace mode, multi-merchant carts, QPay, PayPal, live SocketCluster tracking, address mutation, password reset, account deletion, and saved payment management are excluded. A network key must not be used for this release.
