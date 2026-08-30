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
  createCustomer: vi.fn(),
  getCart: vi.fn(),
  getCustomerOrder: vi.fn(),
  getCustomerPlaces: vi.fn(),
  loginCustomer: vi.fn(),
  removeCartItem: vi.fn(),
  requestCustomerCreationCode: vi.fn(),
  requestSmsLogin: vi.fn(),
  updateCartItem: vi.fn(),
  updateCustomer: vi.fn(),
  verifyCustomerCode: vi.fn()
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
    vi.mocked(loginCustomer).mockResolvedValue({ token: 'customer_token', id: 'customer_1', email: 'test@example.com' });

    const response = await POST(new Request('http://localhost/api/storefront/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identity: 'test@example.com', password: 'secret' })
    }));
    const payload = await response.json();

    expect(payload.customer.id).toBe('customer_1');
    expect(response.headers.get('set-cookie')).toContain('customer_token=customer_token');
    expect(response.headers.get('set-cookie')).toContain('customer_email=test%40example.com');
  });

  it('requests SMS login without setting session cookies', async () => {
    const { requestSmsLogin } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/auth/sms/route');
    vi.mocked(requestSmsLogin).mockResolvedValue({ ok: true });

    const response = await POST(new Request('http://localhost/api/storefront/auth/sms', {
      method: 'POST',
      body: JSON.stringify({ phone: '+15555550100' })
    }));
    const payload = await response.json();

    expect(payload.ok).toBe(true);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('sets customer cookies after SMS verification', async () => {
    const { verifyCustomerCode } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/auth/sms/route');
    vi.mocked(verifyCustomerCode).mockResolvedValue({ token: 'customer_token', id: 'customer_1', phone: '+15555550100' });

    const response = await POST(new Request('http://localhost/api/storefront/auth/sms', {
      method: 'POST',
      body: JSON.stringify({ phone: '+15555550100', code: '123456' })
    }));

    expect(response.headers.get('set-cookie')).toContain('customer_token=customer_token');
    expect(response.headers.get('set-cookie')).toContain('customer_phone=%2B15555550100');
  });

  it('requests an account creation code', async () => {
    const { requestCustomerCreationCode } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/auth/register/route');
    vi.mocked(requestCustomerCreationCode).mockResolvedValue({ ok: true });

    const response = await POST(new Request('http://localhost/api/storefront/auth/register', {
      method: 'POST',
      body: JSON.stringify({ identity: 'test@example.com', mode: 'email' })
    }));
    const payload = await response.json();

    expect(payload.ok).toBe(true);
    expect(requestCustomerCreationCode).toHaveBeenCalledWith('test@example.com', 'email');
  });

  it('creates an account and sets customer cookies', async () => {
    const { createCustomer } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/auth/register/route');
    vi.mocked(createCustomer).mockResolvedValue({ token: 'customer_token', id: 'customer_1', name: 'Test Customer' });

    const response = await POST(new Request('http://localhost/api/storefront/auth/register', {
      method: 'POST',
      body: JSON.stringify({ identity: 'test@example.com', code: '123456', name: 'Test Customer' })
    }));
    const payload = await response.json();

    expect(payload.customer.id).toBe('customer_1');
    expect(response.headers.get('set-cookie')).toContain('customer_token=customer_token');
    expect(response.headers.get('set-cookie')).toContain('customer_name=Test%20Customer');
  });

  it('reports authenticated session state from cookies', async () => {
    const { GET } = await import('@/app/api/storefront/auth/session/route');
    cookieValues.set('customer_token', 'customer_token');
    cookieValues.set('customer_id', 'customer_1');
    cookieValues.set('customer_email', 'test@example.com');

    const response = await GET();
    const payload = await response.json();

    expect(payload).toMatchObject({
      authenticated: true,
      customer: { id: 'customer_1', email: 'test@example.com' }
    });
  });

  it('clears customer cookies on logout', async () => {
    const { POST } = await import('@/app/api/storefront/auth/logout/route');

    const response = await POST();

    expect(response.headers.get('set-cookie')).toContain('customer_token=');
    expect(response.headers.get('set-cookie')).toContain('customer_id=');
    expect(response.headers.get('set-cookie')).toContain('customer_email=');
  });

  it('loads saved customer places', async () => {
    const { getCustomerPlaces } = await import('@/lib/fleetbase/storefront');
    const { GET } = await import('@/app/api/storefront/customer/places/route');
    vi.mocked(getCustomerPlaces).mockResolvedValue([{ id: 'place_1', name: 'Home', address: '100 Main Street' }]);

    const response = await GET();
    const payload = await response.json();

    expect(payload.places).toEqual([{ id: 'place_1', name: 'Home', address: '100 Main Street' }]);
  });

  it('updates the authenticated customer profile and refreshes session cookies', async () => {
    const { updateCustomer } = await import('@/lib/fleetbase/storefront');
    const { PATCH } = await import('@/app/api/storefront/customer/profile/route');
    cookieValues.set('customer_id', 'customer_1');
    vi.mocked(updateCustomer).mockResolvedValue({ id: 'customer_1', name: 'Ada Lovelace', email: 'ada@example.com', phone: '+15555550100' });

    const response = await PATCH(new Request('http://localhost/api/storefront/customer/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name: 'Ada Lovelace', email: 'ada@example.com', phone: '+15555550100' })
    }));

    expect(response.status).toBe(200);
    expect(updateCustomer).toHaveBeenCalledWith('customer_1', expect.objectContaining({ name: 'Ada Lovelace' }));
    expect(response.headers.get('set-cookie')).toContain('customer_name=Ada%20Lovelace');
  });

  it('prepares checkout with the customer cookie fallback', async () => {
    const { beforeCheckout } = await import('@/lib/fleetbase/storefront');
    const { POST } = await import('@/app/api/storefront/checkout/prepare/route');
    cookieValues.set('customer_id', 'customer_1');
    vi.mocked(beforeCheckout).mockResolvedValue({ checkout: 'chkt_1', token: 'checkout_token' });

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
