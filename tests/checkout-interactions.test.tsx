// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Cart, Order } from '@/lib/types';

const stripeState = vi.hoisted(() => ({
  stripe: null as null | { confirmPayment: ReturnType<typeof vi.fn> },
  elements: null as null | Record<string, unknown>,
  loadStripe: vi.fn()
}));

vi.mock('@stripe/stripe-js', () => ({ loadStripe: stripeState.loadStripe }));
vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: { children: React.ReactNode }) => React.createElement('div', { 'data-testid': 'elements' }, children),
  PaymentElement: () => React.createElement('div', { 'data-testid': 'payment-element' }),
  useStripe: () => stripeState.stripe,
  useElements: () => stripeState.elements
}));

const fullCart: Cart = {
  id: 'cart_1', currency: 'USD', subtotal: 1000,
  items: [{ id: 'line_1', product_id: 'prod_1', name: 'Pizza', quantity: 1, subtotal: 1000 }]
};
const placedOrder: Order = { id: 'order_1', public_id: 'public_1', status: 'created' };

function json(body: unknown, status = 200) {
  return Promise.resolve(Response.json(body, { status }));
}

function initialFetch(overrides: { cart?: Cart | null; gateways?: unknown[]; fail?: boolean } = {}) {
  return vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (overrides.fail) return Promise.reject(new Error('offline'));
    if (url.endsWith('/cart')) return json({ cart: overrides.cart === undefined ? fullCart : overrides.cart });
    if (url.endsWith('/gateways')) return json({ gateways: overrides.gateways ?? [{ id: 'stripe', code: 'stripe', name: 'Card' }, { id: 'cash', code: 'cash', name: 'Cash' }, { id: 'crypto', code: 'crypto' }] });
    if (url.endsWith('/store-locations')) return json({ locations: [{ id: 'location_1', name: 'Main', place: { id: 'origin_1' } }] });
    if (url.endsWith('/customer/places')) return json({ places: [{ id: 'destination_1', name: 'Home' }] });
    throw new Error(`Unexpected request: ${url}`);
  });
}

async function loadCheckout(publishableKey?: string) {
  if (publishableKey === undefined) delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  else vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', publishableKey);
  vi.resetModules();
  return (await import('@/features/checkout/checkout-page-client')).CheckoutPageClient;
}

describe('checkout interactions', () => {
  beforeEach(() => {
    stripeState.loadStripe.mockReset().mockReturnValue(Promise.resolve({}));
    stripeState.stripe = null;
    stripeState.elements = null;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it('calculates delivery, confirms Stripe payment, captures, and renders success', async () => {
    const fetch = initialFetch();
    fetch.mockImplementationOnce(() => json({ cart: fullCart }))
      .mockImplementationOnce(() => json({ gateways: [{ id: 'stripe', code: 'stripe', name: 'Card' }] }))
      .mockImplementationOnce(() => json({ locations: [{ id: 'location_1', name: 'Main', place: { id: 'origin_1' } }] }))
      .mockImplementationOnce(() => json({ places: [{ id: 'destination_1', name: 'Home' }] }))
      .mockImplementationOnce(() => json({ quote: { id: 'quote_1', amount: 500, currency: 'USD' } }))
      .mockImplementationOnce(() => json({ token: 'checkout_1', clientSecret: 'secret_1' }))
      .mockImplementationOnce(() => json({ token: 'checkout_1', clientSecret: 'secret_1' }))
      .mockImplementationOnce(() => json({ order: placedOrder }));
    vi.stubGlobal('fetch', fetch);
    stripeState.stripe = { confirmPayment: vi.fn().mockResolvedValue({ paymentIntent: { status: 'succeeded' } }) };
    stripeState.elements = {};
    const Checkout = await loadCheckout('pk_test_fixture');
    render(<Checkout />);
    await screen.findByText('Home');
    fireEvent.change(screen.getByLabelText('Pickup location'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Pickup location'), { target: { value: 'origin_1' } });
    fireEvent.change(screen.getByLabelText('Delivery address'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Delivery address'), { target: { value: 'destination_1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Calculate delivery' }));
    expect(await screen.findByText('$5.00')).toBeTruthy();
    fireEvent.change(document.querySelector('textarea')!, { target: { value: 'At the door' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to secure payment' }));
    expect(await screen.findByTestId('payment-element')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await screen.findByRole('button', { name: 'Continue to secure payment' });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to secure payment' }));
    await screen.findByTestId('payment-element');
    fireEvent.click(screen.getByRole('button', { name: 'Pay and place order' }));
    expect(await screen.findByText('Order placed')).toBeTruthy();
    expect(screen.getByText('public_1')).toBeTruthy();
  });

  it('supports delivery cash capture and reports quote, prepare, and capture errors', async () => {
    const fetch = initialFetch();
    vi.stubGlobal('fetch', fetch);
    const Checkout = await loadCheckout('pk_test_fixture');
    const { container } = render(<Checkout />);
    await screen.findByText('Home');
    fireEvent.change(screen.getByLabelText('Payment method'), { target: { value: 'cash' } });
    fetch.mockImplementationOnce(() => json({ error: 'No courier.' }, 409));
    fireEvent.click(screen.getByRole('button', { name: 'Calculate delivery' }));
    expect((await screen.findByRole('status')).textContent).toContain('No courier.');
    fetch.mockImplementationOnce(() => json({ quote: { id: 'quote_1', amount: 500 } }));
    fireEvent.click(screen.getByRole('button', { name: 'Calculate delivery' }));
    await screen.findByText('$5.00');
    fetch.mockImplementationOnce(() => json({ error: 'Prepare failed.' }, 500));
    fireEvent.submit(container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('Prepare failed.');
    fetch.mockImplementationOnce(() => json({ token: 'checkout_1' }));
    fetch.mockImplementationOnce(() => json({ error: 'Capture failed.' }, 500));
    fireEvent.submit(container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('Capture failed.');
    fetch.mockImplementationOnce(() => json({ token: 'checkout_1' }));
    fetch.mockImplementationOnce(() => json({ order: { id: 'order_without_public_id' } }));
    fireEvent.submit(container.querySelector('form')!);
    expect(await screen.findByText('Order placed')).toBeTruthy();
  });

  it('covers empty, missing gateway, missing quote, cash pickup, bad Stripe config, and load failure', async () => {
    const Checkout = await loadCheckout();
    let fetch = initialFetch({ cart: null, gateways: [] });
    vi.stubGlobal('fetch', fetch);
    let view = render(<Checkout />);
    await screen.findByText(/Your cart is empty/);
    fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('Your cart is empty.');
    cleanup();

    fetch = initialFetch({ gateways: [] }); vi.stubGlobal('fetch', fetch); view = render(<Checkout />);
    await screen.findByText('Home'); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('No supported payment method');
    cleanup();

    fetch = initialFetch(); vi.stubGlobal('fetch', fetch); view = render(<Checkout />);
    await screen.findByText('Home'); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('Calculate delivery');
    fireEvent.click(screen.getByLabelText('Pickup order'));
    fireEvent.change(screen.getByLabelText('Payment method'), { target: { value: 'cash' } });
    fetch.mockImplementationOnce(() => json({ token: 'checkout_1' }));
    fetch.mockImplementationOnce(() => json({ order: placedOrder }));
    fireEvent.submit(view.container.querySelector('form')!);
    expect(await screen.findByText('Order placed')).toBeTruthy();
    cleanup();

    fetch = initialFetch(); vi.stubGlobal('fetch', fetch); view = render(<Checkout />);
    await screen.findByText('Home');
    fireEvent.click(screen.getByLabelText('Pickup order'));
    fireEvent.change(screen.getByLabelText('Payment method'), { target: { value: 'stripe' } });
    fetch.mockImplementationOnce(() => json({ token: 'checkout_1', clientSecret: 'secret_1' }));
    fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('Card payments are not configured');
    cleanup();

    fetch = initialFetch({ fail: true }); vi.stubGlobal('fetch', fetch); render(<Checkout />);
    expect((await screen.findByRole('status')).textContent).toContain('Unable to load checkout');
    cleanup();

    fetch = initialFetch({ gateways: [{ id: 'cash', name: 'Cash' }] }); vi.stubGlobal('fetch', fetch); render(<Checkout />);
    expect(await screen.findByRole('option', { name: 'Cash' })).toBeTruthy();
    cleanup();

    fetch = initialFetch(); vi.stubGlobal('fetch', fetch); view = render(<Checkout />);
    await screen.findByText('Home');
    fireEvent.click(screen.getByLabelText('Pickup order'));
    fetch.mockImplementationOnce(() => Promise.reject('non-error'));
    fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('status')).textContent).toContain('Unable to place order.');
  });
});

describe('Stripe payment form boundaries', () => {
  beforeEach(() => { vi.unstubAllGlobals(); stripeState.stripe = null; stripeState.elements = null; });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('guards unavailable Stripe and reports confirmation, state, transport, and unknown failures', async () => {
    const { StripePaymentForm } = await import('@/features/checkout/stripe-payment-form');
    const captured = vi.fn();
    const cancelled = vi.fn();
    const renderForm = () => render(<StripePaymentForm checkoutToken="checkout_1" notes="note" onCaptured={captured} onCancel={cancelled} />);
    let view = renderForm();
    fireEvent.submit(view.container.querySelector('form')!);
    expect(captured).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(cancelled).toHaveBeenCalled();
    cleanup();

    stripeState.elements = {};
    stripeState.stripe = { confirmPayment: vi.fn().mockResolvedValue({ error: {} }) };
    view = renderForm(); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toContain('Payment could not be confirmed.'); cleanup();

    stripeState.stripe = { confirmPayment: vi.fn().mockResolvedValue({ paymentIntent: { status: 'requires_action' } }) };
    view = renderForm(); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toContain('Payment is not ready'); cleanup();

    stripeState.stripe = { confirmPayment: vi.fn().mockResolvedValue({ paymentIntent: { status: 'processing' } }) };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'Capture unavailable.' }, { status: 503 })));
    view = renderForm(); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toContain('Capture unavailable.'); cleanup();

    stripeState.stripe = { confirmPayment: vi.fn().mockResolvedValue({ paymentIntent: { status: 'succeeded' } }) };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({}, { status: 500 })));
    view = renderForm(); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toContain('Unable to place order.'); cleanup();

    stripeState.stripe = { confirmPayment: vi.fn().mockRejectedValue('not-an-error') };
    view = renderForm(); fireEvent.submit(view.container.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toContain('Unable to complete payment.');
  });
});
