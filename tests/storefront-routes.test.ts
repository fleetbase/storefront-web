import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cookieValues = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const value = cookieValues.get(name);
      return value ? { value } : undefined;
    }
  })),
  headers: vi.fn(async () => ({
    get: () => 'en'
  }))
}));

vi.mock('@/lib/fleetbase/storefront', () => ({
  addCartItem: vi.fn(),
  beforeCheckout: vi.fn(),
  captureCheckout: vi.fn(),
  getCart: vi.fn(),
  getCustomerOrder: vi.fn(),
  loginCustomer: vi.fn(),
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn()
}));

describe('storefront route handlers', () => {
  beforeEach(() => {
    cookieValues.clear();
    vi.stubEnv('STOREFRONT_KEY', 'store_test');
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('creates or loads a cart and persists the cart cookie', async () => {
    const { getCart } = await import('@/lib/fleetbase/storefront');
    const { GET } = await import('@/app/api/storefront/cart/route');
    vi.mocked(getCart).mockResolvedValue({ id: 'cart_1', items: [] });

    const response = await GET();
    const payload = await response.json();

    expect(payload.cart.id).toBe('cart_1');
    expect(response.headers.get('set-cookie')).toContain('cart_id=cart_1');
  });

  it('adds a cart item through the local proxy route', async () => {
    const { addCartItem } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/cart/items/route');
    cookieValues.set('cart_id', 'cart_1');
    vi.mocked(addCartItem).mockResolvedValue({ id: 'cart_1', items: [{ id: 'line_1', product_id: 'prod_1', name: 'Test', quantity: 1, subtotal: 1299 }] });

    const response = await POST(new Request('http://localhost/api/storefront/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId: 'prod_1', quantity: 1 })
    }));
    const payload = await response.json();

    expect(payload.cart.items).toHaveLength(1);
    expect(addCartItem).toHaveBeenCalledWith('cart_1', 'prod_1', expect.objectContaining({ quantity: 1 }));
  });

  it('sets customer cookies on password login', async () => {
    const { loginCustomer } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/auth/login/route');
    vi.mocked(loginCustomer).mockResolvedValue({ token: 'customer_token', customer: { id: 'customer_1', email: 'test@example.com' } });

    const response = await POST(new Request('http://localhost/api/storefront/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identity: 'test@example.com', password: 'secret' })
    }));
    const payload = await response.json();

    expect(payload.customer.id).toBe('customer_1');
    expect(response.headers.get('set-cookie')).toContain('customer_token=customer_token');
  });

  it('prepares checkout with the customer cookie fallback', async () => {
    const { beforeCheckout } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/checkout/prepare/route');
    cookieValues.set('customer_id', 'customer_1');
    vi.mocked(beforeCheckout).mockResolvedValue({ token: 'checkout_token' });

    const response = await POST(new Request('http://localhost/api/storefront/checkout/prepare', {
      method: 'POST',
      body: JSON.stringify({ gateway: 'stripe', cart: 'cart_1', pickup: true })
    }));
    const payload = await response.json();

    expect(payload.token).toBe('checkout_token');
    expect(beforeCheckout).toHaveBeenCalledWith(expect.objectContaining({ customer: 'customer_1', cart: 'cart_1' }));
  });

  it('captures checkout and clears the cart cookie', async () => {
    const { captureCheckout } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/checkout/capture/route');
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.mocked(captureCheckout).mockResolvedValue({ id: 'order_1', status: 'created' });

    const response = await POST(new Request('http://localhost/api/storefront/checkout/capture', {
      method: 'POST',
      body: JSON.stringify({ token: 'checkout_token' })
    }));
    const payload = await response.json();

    expect(payload.order.id).toBe('order_1');
    expect(response.headers.get('set-cookie')).toContain('cart_id=');
    info.mockRestore();
  });
});
