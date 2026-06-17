# Demo Store Validation

Use this checklist before cutting `v0.1.0`.

## Storefront Data

- Store name, description, logo, backdrop, currency, and network/store mode load.
- Store and marketplace directory pages load.
- Store profile pages show products.

## Catalog

- Product listing loads.
- Product detail loads by ID or slug.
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

## Cart and Checkout

- Cart is created and persisted with the `cart_id` cookie.
- Add, update quantity, remove item, and empty-state flows work.
- Pickup checkout prepares and captures an order.
- Delivery checkout fetches a service quote before capture.
- Stripe confirmation works with test keys.

Record API mismatches as frontend fixes or upstream Storefront API issues.
