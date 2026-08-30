# Plugin Guide

Storefront Web plugins are trusted build-time TypeScript modules registered in `storefront.config.ts`. Runtime installation of arbitrary code is out of scope for v0.1.

## Plugin Shape

```tsx
import type { StorefrontPlugin } from '@/plugins/types';

export const examplePlugin: StorefrontPlugin = {
  id: 'example',
  name: 'Example Plugin',
  slots: {
    'Header.before': [ExampleBanner]
  },
  serverHooks: {
    beforeCheckoutCapture(payload) {
      return payload;
    },
    afterOrderPlaced(order) {
      console.info(order);
    }
  }
};
```

Register plugins in `storefront.config.ts`:

```ts
plugins: [stripePlugin, checkoutMessagePlugin, promoBannerPlugin, analyticsPlugin]
```

## Slots

Slots render React components in stable storefront locations.

| Slot | Purpose |
| --- | --- |
| `Header.before` | Full-width content above the header. |
| `Header.after` | Content below the header. |
| `ProductCard.badges` | Badges or product metadata inside product cards. |
| `ProductDetail.afterOptions` | Product detail content after variant/addon controls. |
| `Cart.summary` | Cart summary extensions. |
| `Checkout.paymentMethods` | Payment guidance or payment UI extensions. |
| `OrderDetail.afterStatus` | Order detail status extensions. |
| `Footer.columns` | Footer columns and links. |

Slot components receive the `props` passed by the host component. Treat props as read-only.

## Server Hooks

| Hook | When it runs |
| --- | --- |
| `beforeCheckoutCapture(payload)` | Before the local checkout capture route calls Fleetbase. Return the final payload. |
| `afterOrderPlaced(order)` | After Fleetbase returns a captured order. Use for analytics, notifications, and logging. |

Hooks run in registration order. Keep hooks idempotent and avoid long-running work in the request path.

## Compatibility Rules

- New slots and hooks should be additive.
- Existing slot names should not be renamed in a patch release.
- Plugin authors should not depend on private component internals.
- Plugins run as trusted app code and can access environment variables available to the app.

## Included Examples

- `promo-banner`: renders `NEXT_PUBLIC_PROMO_BANNER` above the header.
- `checkout-message`: renders `NEXT_PUBLIC_CHECKOUT_MESSAGE` near checkout payment methods.
- `analytics`: posts `order.placed` events to `STOREFRONT_ANALYTICS_WEBHOOK_URL` when configured, otherwise logs locally.
