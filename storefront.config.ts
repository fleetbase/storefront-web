import type { StorefrontWebConfig } from './lib/config';
import { analyticsPlugin } from './plugins/analytics';
import { checkoutMessagePlugin } from './plugins/checkout-message';
import { promoBannerPlugin } from './plugins/promo-banner';
import { stripePlugin } from './plugins/stripe';

const config: StorefrontWebConfig = {
  name: 'Fleetbase Storefront Web',
  defaultLocale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'en',
  defaultTheme: process.env.NEXT_PUBLIC_DEFAULT_THEME ?? 'default',
  routes: {
    home: '/',
    cart: '/cart',
    checkout: '/checkout',
    account: '/account',
    orders: '/orders'
  },
  features: {
    search: true,
    customerAccounts: true,
    pickup: true,
    delivery: true,
    tips: true,
    orderHistory: true,
    // Marketplace checkout is intentionally held for a later release. Network
    // catalogs require merchant/location-aware cart and multi-origin quoting.
    marketplace: false
  },
  plugins: [stripePlugin, checkoutMessagePlugin, promoBannerPlugin, analyticsPlugin]
};

export default config;
