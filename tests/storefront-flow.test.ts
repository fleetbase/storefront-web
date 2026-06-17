import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addCartItem, beforeCheckout, captureCheckout, getCart, getProduct, getProducts } from '@/lib/fleetbase/storefront';

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined
  })),
  headers: vi.fn(async () => ({
    get: () => 'en'
  }))
}));

describe('mocked storefront customer flow', () => {
  beforeEach(() => {
    vi.stubEnv('STOREFRONT_KEY', 'store_test');
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.endsWith('/storefront/v1/products')) {
        return Response.json([{ id: 'prod_1', name: 'Test Product', price: 1299 }]);
      }

      if (url.endsWith('/storefront/v1/products/prod_1')) {
        return Response.json({ id: 'prod_1', name: 'Test Product', price: 1299 });
      }

      if (url.endsWith('/storefront/v1/carts')) {
        return Response.json({ id: 'cart_1', items: [] });
      }

      if (url.endsWith('/storefront/v1/carts/cart_1/prod_1') && method === 'POST') {
        return Response.json({ id: 'cart_1', items: [{ id: 'line_1', product_id: 'prod_1', name: 'Test Product', quantity: 1, subtotal: 1299 }] });
      }

      if (url.includes('/storefront/v1/checkouts/before')) {
        return Response.json({ token: 'checkout_token' });
      }

      if (url.endsWith('/storefront/v1/checkouts/capture') && method === 'POST') {
        return Response.json({ id: 'order_1', status: 'created' });
      }

      return Response.json({ message: `Unhandled ${method} ${url}` }, { status: 404 });
    }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('browses, adds to cart, prepares checkout, and captures an order', async () => {
    await expect(getProducts()).resolves.toMatchObject([{ id: 'prod_1' }]);
    await expect(getProduct('prod_1')).resolves.toMatchObject({ name: 'Test Product' });
    await expect(getCart()).resolves.toMatchObject({ id: 'cart_1' });
    await expect(addCartItem('cart_1', 'prod_1', { quantity: 1 })).resolves.toMatchObject({ items: [{ id: 'line_1' }] });
    await expect(beforeCheckout({ gateway: 'stripe', cart: 'cart_1', pickup: true })).resolves.toMatchObject({ token: 'checkout_token' });
    await expect(captureCheckout({ token: 'checkout_token' })).resolves.toMatchObject({ id: 'order_1' });
  });
});
