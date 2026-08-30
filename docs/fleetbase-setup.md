# Fleetbase Setup Guide

Use Fleetbase Console as the management layer for Storefront Web.

## Storefront Key

1. Create or select a Fleetbase Storefront store or network.
2. Generate a Storefront key.
3. Set it as `STOREFRONT_KEY` in Storefront Web.
4. Set `FLEETBASE_HOST` to the Fleetbase API host.

## Catalog

Create products with:

- Name and description.
- Price and currency.
- Images.
- Categories and tags.
- Variants and addon categories when needed.
- Availability/status configured for public storefront display.

## Payments

Enable gateways in Fleetbase Console, then configure matching public browser settings in Storefront Web. For Stripe, set:

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
```

## Launch Checklist

- Storefront key is scoped to the intended store or network.
- Products, images, categories, and prices render in Storefront Web.
- Cart create, add, update, and remove flows work.
- Password and SMS sign-in work.
- Account creation code request and registration work.
- Account dashboard shows orders, saved places, and session profile details.
- Pickup checkout works.
- Delivery quote and checkout work for the target service area.
- Stripe prepare/capture creates a Fleetbase order.
- `NEXT_PUBLIC_SITE_URL` matches the production domain.
- `NEXT_PUBLIC_IMAGE_HOSTS` contains only required asset/CDN hosts.
- `/api/health` returns `ok: true`.
