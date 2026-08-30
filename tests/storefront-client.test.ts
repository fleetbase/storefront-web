import { beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/fleetbase/server', () => ({ storefrontRequest: request }));

describe('Storefront API client contract', () => {
  beforeEach(() => request.mockReset());

  it('maps every public operation to the supported Storefront API route', async () => {
    const api = await import('@/lib/fleetbase/storefront');
    request.mockResolvedValue([]);
    await api.getStorefrontAbout();
    await api.getProducts({ page: 2 });
    await api.getProduct('prod_1');
    await api.getCategories({ limit: 10 });
    await api.searchProducts('pizza', { page: 1 });
    await api.getNetworkStores();
    await api.getGateways();
    await api.getStoreLocations({ limit: 25 });
    await api.getCart();
    await api.getCart('cart_1');
    await api.addCartItem('cart_1', 'prod_1', { quantity: 2 });
    await api.updateCartItem('cart_1', 'line_1', { quantity: 3 });
    await api.removeCartItem('cart_1', 'line_1');
    await api.emptyCart('cart_1');
    await api.loginCustomer({ identity: 'a@b.test', password: 'password' });
    await api.requestSmsLogin('+15555550100');
    await api.verifyCustomerCode('+15555550100', '123456');
    await api.requestCustomerCreationCode('a@b.test', 'email');
    await api.createCustomer({ identity: 'a@b.test', name: 'Ada', password: 'password', code: '123456' });
    await api.getCustomer('customer_1');
    await api.updateCustomer('customer_1', { name: 'Ada', email: 'a@b.test', phone: '' });
    await api.getCustomerPlaces();
    await api.getCustomerOrders({ page: 3 });
    await api.getServiceQuoteFromCart({ cart: 'cart_1' });
    await api.beforeCheckout({ customer: 'customer_1', gateway: 'stripe', cart: 'cart_1', pickup: true });
    await api.updateStripePaymentIntent({ token: 'checkout_1' });
    await api.captureCheckout({ token: 'checkout_1' });

    expect(request.mock.calls.map(([path]) => path)).toEqual([
      'about', 'products', 'products/prod_1', 'categories', 'search', 'stores', 'gateways', 'store-locations',
      'carts', 'carts/cart_1', 'carts/cart_1/prod_1', 'carts/cart_1/line_1', 'carts/cart_1/line_1',
      'carts/cart_1/empty', 'customers/login', 'customers/login-with-sms', 'customers/verify-code',
      'customers/request-creation-code', 'customers', 'customers/customer_1', 'customers/customer_1', 'customers/places',
      'customers/orders', 'service-quotes/from-cart', 'checkouts/before',
      'checkouts/stripe-update-payment-intent', 'checkouts/capture'
    ]);
    expect(request).toHaveBeenCalledWith('customers/customer_1', expect.objectContaining({ authenticated: true }));
    expect(request).toHaveBeenCalledWith('customers/customer_1', expect.objectContaining({ method: 'PUT', authenticated: true }));
    expect(request).toHaveBeenCalledWith('search', expect.objectContaining({ query: { query: 'pizza', page: 1 } }));
  });

  it('finds orders by internal or public ID and rejects missing orders', async () => {
    const { getCustomerOrder } = await import('@/lib/fleetbase/storefront');
    request.mockResolvedValueOnce([{ id: 'order_1', public_id: 'public_1' }]);
    await expect(getCustomerOrder('order_1')).resolves.toMatchObject({ id: 'order_1' });
    request.mockResolvedValueOnce([{ id: 'order_1', public_id: 'public_1' }]);
    await expect(getCustomerOrder('public_1')).resolves.toMatchObject({ public_id: 'public_1' });
    request.mockResolvedValueOnce([]);
    await expect(getCustomerOrder('missing')).rejects.toThrow('Order not found');
  });
});
