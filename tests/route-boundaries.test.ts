import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cookieValues = new Map<string, string>();
const allowed = vi.hoisted(() => vi.fn(async () => ({ allowed: true, limit: 10, remaining: 9, resetAt: Date.now() + 1000 })));
const hooks = vi.hoisted(() => ({
  before: vi.fn(async (value: unknown) => value),
  after: vi.fn(async (): Promise<Array<{ pluginId: string; message: string }>> => [])
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({ get: (name: string) => cookieValues.has(name) ? { value: cookieValues.get(name) } : undefined })),
  headers: vi.fn(async () => ({ get: () => 'en' }))
}));
vi.mock('@/lib/rate-limit', async (load) => ({ ...(await load<typeof import('@/lib/rate-limit')>()), checkRateLimit: allowed }));
vi.mock('@/plugins/registry', async (load) => ({ ...(await load<typeof import('@/plugins/registry')>()), runBeforeCheckoutCaptureHooks: hooks.before, runAfterOrderPlacedHooks: hooks.after }));
vi.mock('@/lib/fleetbase/storefront', () => ({
  addCartItem: vi.fn(), updateCartItem: vi.fn(), removeCartItem: vi.fn(), emptyCart: vi.fn(), getCart: vi.fn(),
  getGateways: vi.fn(), getStoreLocations: vi.fn(), getCustomerOrders: vi.fn(), getCustomerOrder: vi.fn(), getCustomerPlaces: vi.fn(),
  getServiceQuoteFromCart: vi.fn(), beforeCheckout: vi.fn(), captureCheckout: vi.fn(),
  loginCustomer: vi.fn(), requestSmsLogin: vi.fn(), verifyCustomerCode: vi.fn(), requestCustomerCreationCode: vi.fn(), createCustomer: vi.fn(), updateCustomer: vi.fn()
}));

describe('local route failure and mutation boundaries', () => {
  beforeEach(() => { cookieValues.clear(); vi.clearAllMocks(); allowed.mockResolvedValue({ allowed: true, limit: 10, remaining: 9, resetAt: Date.now() + 1000 }); hooks.before.mockImplementation(async (value) => value); hooks.after.mockResolvedValue([]); });
  afterEach(() => vi.restoreAllMocks());

  it('rate limits every authentication mutation', async () => {
    allowed.mockResolvedValue({ allowed: false, limit: 10, remaining: 0, resetAt: Date.now() + 1000 });
    const request = (body: unknown) => new Request('http://localhost/auth', { method: 'POST', body: JSON.stringify(body) });
    const login = await import('@/app/api/storefront/auth/login/route');
    const sms = await import('@/app/api/storefront/auth/sms/route');
    const register = await import('@/app/api/storefront/auth/register/route');
    expect((await login.POST(request({ identity: 'a@b.com', password: 'x' }))).status).toBe(429);
    expect((await sms.POST(request({ phone: '+15555550100' }))).status).toBe(429);
    expect((await register.POST(request({ identity: 'a@b.com', mode: 'email' }))).status).toBe(429);
  });

  it('normalizes authentication upstream failures', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    vi.mocked(api.loginCustomer).mockRejectedValue(new Error('secret'));
    vi.mocked(api.requestSmsLogin).mockRejectedValue(new Error('secret'));
    vi.mocked(api.requestCustomerCreationCode).mockRejectedValue(new Error('secret'));
    const request = (body: unknown) => new Request('http://localhost/auth', { method: 'POST', body: JSON.stringify(body) });
    expect((await (await import('@/app/api/storefront/auth/login/route')).POST(request({ identity: 'a@b.com', password: 'x' }))).status).toBe(401);
    expect((await (await import('@/app/api/storefront/auth/sms/route')).POST(request({ phone: '+15555550100' }))).status).toBe(400);
    expect((await (await import('@/app/api/storefront/auth/register/route')).POST(request({ identity: 'a@b.com', mode: 'email' }))).status).toBe(400);
  });

  it('reports unauthenticated and invalid authenticated sessions and clears invalid cookies', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    const route = await import('@/app/api/storefront/auth/session/route');
    expect(await (await route.GET()).json()).toEqual({ authenticated: false, customer: null });
    cookieValues.set('customer_token', 'token'); cookieValues.set('customer_id', 'customer_1');
    vi.mocked(api.getCustomerPlaces).mockRejectedValue(new Error('expired'));
    const response = await route.GET();
    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toContain('customer_token=');
    cookieValues.set('customer_name', 'Ada'); cookieValues.set('customer_email', 'ada@example.com'); cookieValues.set('customer_phone', '123');
    vi.mocked(api.getCustomerPlaces).mockResolvedValueOnce([]);
    expect(await (await route.GET()).json()).toMatchObject({ authenticated: true, customer: { name: 'Ada', email: 'ada@example.com', phone: '123' } });
  });

  it('creates a cart when mutating without a cookie, then updates and removes lines', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    const route = await import('@/app/api/storefront/cart/items/route');
    const cart = { id: 'cart_1', items: [] };
    vi.mocked(api.getCart).mockResolvedValue(cart);
    vi.mocked(api.addCartItem).mockResolvedValue(cart);
    vi.mocked(api.updateCartItem).mockResolvedValue(cart);
    vi.mocked(api.removeCartItem).mockResolvedValue(cart);
    const request = (method: string, body: unknown) => new Request('http://localhost/cart', { method, body: JSON.stringify(body) });
    expect((await route.POST(request('POST', { productId: 'prod_1' }))).status).toBe(200);
    expect((await route.PUT(request('PUT', { lineItemId: 'line_1', quantity: 2 }))).status).toBe(200);
    expect((await route.DELETE(request('DELETE', { lineItemId: 'line_1' }))).status).toBe(200);
    vi.mocked(api.updateCartItem).mockRejectedValueOnce(new Error('failure'));
    expect((await route.PUT(request('PUT', { lineItemId: 'line_1', quantity: 2 }))).status).toBe(500);
    vi.mocked(api.removeCartItem).mockRejectedValueOnce(new Error('failure'));
    expect((await route.DELETE(request('DELETE', { lineItemId: 'line_1' }))).status).toBe(500);
    vi.mocked(api.getCart).mockRejectedValueOnce(new Error('failure'));
    expect((await route.POST(request('POST', { productId: 'prod_1' }))).status).toBe(500);
  });

  it('empties existing carts, handles no cart, and normalizes cart errors', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    const route = await import('@/app/api/storefront/cart/route');
    expect(await (await route.DELETE()).json()).toEqual({ cart: null });
    cookieValues.set('cart_id', 'cart_1');
    vi.mocked(api.emptyCart).mockResolvedValue({ id: 'cart_1', items: [] });
    expect((await route.DELETE()).status).toBe(200);
    vi.mocked(api.emptyCart).mockRejectedValueOnce(new Error('failure'));
    expect((await route.DELETE()).status).toBe(500);
    vi.mocked(api.getCart).mockRejectedValueOnce(new Error('failure'));
    expect((await route.GET()).status).toBe(500);
  });

  it('proxies gateways, store locations, orders, order detail, and quotes with bounded errors', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    vi.mocked(api.getGateways).mockResolvedValue([{ id: 'gateway_1', code: 'cash' }]);
    vi.mocked(api.getStoreLocations).mockResolvedValue([{ id: 'sl_1', name: 'Main' }]);
    vi.mocked(api.getCustomerOrders).mockResolvedValue([{ id: 'order_1' }]);
    vi.mocked(api.getCustomerOrder).mockResolvedValue({ id: 'order_1' });
    vi.mocked(api.getServiceQuoteFromCart).mockResolvedValue({ id: 'quote_1', amount: 100 });
    const gateways = await import('@/app/api/storefront/gateways/route');
    const locations = await import('@/app/api/storefront/store-locations/route');
    const orders = await import('@/app/api/storefront/orders/route');
    const order = await import('@/app/api/storefront/orders/[id]/route');
    const quote = await import('@/app/api/storefront/service-quote/route');
    expect((await gateways.GET()).status).toBe(200);
    expect((await locations.GET(new Request('http://localhost/locations?limit=999'))).status).toBe(200);
    expect((await orders.GET(new Request('http://localhost/orders?page=2&query=test'))).status).toBe(200);
    expect((await order.GET(new Request('http://localhost/orders/order_1'), { params: Promise.resolve({ id: 'order_1' }) })).status).toBe(200);
    expect((await quote.POST(new Request('http://localhost/quote', { method: 'POST', body: JSON.stringify({ cart: 'cart_1', origin: 'place_1', destination: 'place_2' }) }))).status).toBe(200);
    for (const fn of [api.getGateways, api.getStoreLocations, api.getCustomerOrders, api.getCustomerOrder, api.getServiceQuoteFromCart]) vi.mocked(fn as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('secret'));
    expect((await gateways.GET()).status).toBe(500);
    expect((await locations.GET(new Request('http://localhost/locations'))).status).toBe(500);
    expect((await orders.GET(new Request('http://localhost/orders'))).status).toBe(401);
    expect((await order.GET(new Request('http://localhost/orders/missing'), { params: Promise.resolve({ id: 'missing' }) })).status).toBe(404);
    expect((await quote.POST(new Request('http://localhost/quote', { method: 'POST', body: JSON.stringify({ cart: 'cart_1', origin: 'place_1', destination: 'place_2' }) }))).status).toBe(500);
  });

  it('returns saved places and normalizes unauthenticated place errors', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    const places = await import('@/app/api/storefront/customer/places/route');
    vi.mocked(api.getCustomerPlaces).mockResolvedValueOnce([{ id: 'place_1', name: 'Home' }]);
    expect((await places.GET()).status).toBe(200);
    vi.mocked(api.getCustomerPlaces).mockRejectedValueOnce(new Error('secret'));
    expect((await places.GET()).status).toBe(401);
  });

  it('protects profile updates and validates upstream failures', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    const profile = await import('@/app/api/storefront/customer/profile/route');
    const request = (body: unknown) => new Request('http://localhost/profile', { method: 'PATCH', body: JSON.stringify(body) });
    const valid = { name: 'Ada', email: 'ada@example.com', phone: '' };
    expect((await profile.PATCH(request(valid))).status).toBe(401);
    cookieValues.set('customer_id', 'customer_1');
    expect((await profile.PATCH(request({ ...valid, email: 'invalid' }))).status).toBe(400);
    vi.mocked(api.updateCustomer).mockRejectedValueOnce(new Error('failure'));
    expect((await profile.PATCH(request(valid))).status).toBe(500);
  });

  it('requires a customer for checkout and isolates post-order hook warnings', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    const prepare = await import('@/app/api/storefront/checkout/prepare/route');
    const capture = await import('@/app/api/storefront/checkout/capture/route');
    const prepareRequest = () => new Request('http://localhost/prepare', { method: 'POST', body: JSON.stringify({ gateway: 'stripe', cart: 'cart_1', pickup: true }) });
    expect((await prepare.POST(prepareRequest())).status).toBe(401);
    cookieValues.set('customer_id', 'customer_1');
    vi.mocked(api.beforeCheckout).mockRejectedValueOnce(new Error('failure'));
    expect((await prepare.POST(prepareRequest())).status).toBe(500);
    hooks.before.mockResolvedValue({ token: 'checkout_token' });
    vi.mocked(api.captureCheckout).mockResolvedValue({ id: 'order_1' });
    hooks.after.mockResolvedValue([{ pluginId: 'analytics', message: 'failed' }]);
    const response = await capture.POST(new Request('http://localhost/capture', { method: 'POST', body: JSON.stringify({ token: 'checkout_token' }) }));
    expect(response.headers.get('X-Storefront-Hook-Warnings')).toBe('1');
    vi.mocked(api.captureCheckout).mockRejectedValueOnce(new Error('failure'));
    expect((await capture.POST(new Request('http://localhost/capture', { method: 'POST', body: JSON.stringify({ token: 'checkout_token' }) }))).status).toBe(500);
  });
});
