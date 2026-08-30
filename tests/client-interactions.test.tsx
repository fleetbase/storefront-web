// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AddToCartForm } from '@/features/cart/add-to-cart-form';
import { CartPageClient } from '@/features/cart/cart-page-client';
import { LoginPageClient } from '@/features/customer/login-page-client';
import { SmsLoginPageClient } from '@/features/customer/sms-login-page-client';
import { RegisterPageClient } from '@/features/customer/register-page-client';
import { OrdersPageClient } from '@/features/customer/orders-page-client';
import { AccountDashboardClient } from '@/features/customer/account-dashboard-client';
import ErrorPage from '@/app/error';
import type { StorefrontProduct } from '@/lib/types';

const { navigateBrowser } = vi.hoisted(() => ({ navigateBrowser: vi.fn() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('next=/orders') }));
vi.mock('@/lib/navigation', async (load) => {
  const actual = await load<typeof import('@/lib/navigation')>();
  return { ...actual, navigateBrowser };
});

const product: StorefrontProduct = {
  id: 'prod_1', name: 'Pizza', price: 1000, currency: 'USD', is_available: true,
  variants: [{ id: 'size', name: 'Size', required: true, options: [{ id: 'large', name: 'Large', price: 200 }] }],
  addon_categories: [
    { id: 'required', name: 'Required topping', required: true, multi_select: true, addons: [{ id: 'cheese', name: 'Cheese', price: 50 }] },
    { id: 'sauce', name: 'Sauce', multi_select: false, addons: [{ id: 'red', name: 'Red' }, { id: 'white', name: 'White' }] }
  ]
};

function response(body: unknown, status = 200) {
  return Promise.resolve(Response.json(body, { status }));
}

describe('cart customer interactions', () => {
  beforeEach(() => { navigateBrowser.mockReset(); vi.unstubAllGlobals(); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('validates required addons, serializes selections, clamps quantity, and reports add failures and success', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ error: 'Product changed.' }, 409))
      .mockImplementationOnce(() => response({ cart: { id: 'cart_1', items: [] } }));
    vi.stubGlobal('fetch', fetch);
    render(<AddToCartForm product={product} />);
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'large' } });
    fireEvent.click(screen.getByRole('button', { name: /Add/ }));
    expect((await screen.findByRole('status')).textContent).toContain('Choose an option for Required topping.');
    fireEvent.click(screen.getByLabelText(/Cheese/));
    fireEvent.click(screen.getByLabelText(/Cheese/));
    fireEvent.click(screen.getByLabelText(/Cheese/));
    fireEvent.click(screen.getByLabelText('Red'));
    fireEvent.click(screen.getByLabelText('White'));
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '1000' } });
    fireEvent.click(screen.getByRole('button', { name: /Add/ }));
    expect((await screen.findByRole('status')).textContent).toContain('Product changed.');
    fireEvent.click(screen.getByRole('button', { name: /Add/ }));
    expect((await screen.findByRole('status')).textContent).toContain('Added to cart.');
    expect(fetch).toHaveBeenLastCalledWith('/api/storefront/cart/items', expect.objectContaining({ method: 'POST', body: expect.stringContaining('"quantity":999') }));
  });

  it('covers zero-priced selections, non-array addon state, unavailable items, and unknown add failures', async () => {
    const changing: StorefrontProduct = {
      id: 'changing', name: 'Changing', price: 500, is_available: false,
      variants: [{ id: 'variant', name: 'Variant', options: [{ id: 'free', name: 'Free option' }] }],
      addon_categories: [{ id: 'choice', name: 'Choice', multi_select: false, addons: [{ id: 'free-addon', name: 'Free addon', price: 0 }] }]
    };
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue('non-error'));
    const view = render(<AddToCartForm product={changing} />);
    fireEvent.change(screen.getByLabelText('Variant'), { target: { value: 'free' } });
    fireEvent.click(screen.getByLabelText('Free addon'));
    expect(screen.getByRole('button', { name: /Add/ }).hasAttribute('disabled')).toBe(true);
    view.rerender(<AddToCartForm product={{ ...changing, price: undefined, is_available: true, addon_categories: [{ ...changing.addon_categories![0]!, multi_select: true }] } as unknown as StorefrontProduct} />);
    fireEvent.click(screen.getByLabelText('Free addon'));
    fireEvent.click(screen.getByRole('button', { name: /Add/ }));
    expect((await screen.findByRole('status')).textContent).toContain('Unable to add this product');
  });

  it('loads, updates, removes, cancels and confirms emptying a cart', async () => {
    const fullCart = { id: 'cart_1', currency: 'USD', subtotal: 1000, items: [{ id: 'line_1', product_id: 'prod_1', name: 'Pizza', description: 'Hot', quantity: 1, subtotal: 1000 }] };
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ cart: fullCart }))
      .mockImplementationOnce(() => response({ cart: fullCart }))
      .mockImplementationOnce(() => response({ cart: { ...fullCart, items: [] } }))
      .mockImplementationOnce(() => response({ cart: { ...fullCart, items: [] } }));
    vi.stubGlobal('fetch', fetch);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<CartPageClient />);
    expect(await screen.findByText('Pizza')).toBeTruthy();
    fireEvent.blur(screen.getByLabelText('Qty'), { target: { value: '2' } });
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Pizza' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    cleanup();
    fetch.mockReset().mockImplementationOnce(() => response({ cart: fullCart })).mockImplementationOnce(() => response({ cart: null }));
    render(<CartPageClient />);
    await screen.findByText('Pizza');
    fireEvent.click(screen.getByRole('button', { name: 'Empty cart' }));
    expect(confirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Empty cart' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });

  it('shows cart loading errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementationOnce(() => response({ error: 'Cart unavailable.', cart: null }, 500)));
    render(<CartPageClient />);
    expect(await screen.findByText('Cart unavailable.')).toBeTruthy();
  });

  it('handles password login failure and successful safe navigation', async () => {
    const fetch = vi.fn().mockImplementationOnce(() => response({ error: 'No match.' }, 401)).mockImplementationOnce(() => response({ customer: { id: 'customer_1' } }));
    vi.stubGlobal('fetch', fetch);
    render(<LoginPageClient />);
    fireEvent.change(screen.getByLabelText('Email or phone'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('status')).textContent).toContain('No match.');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(navigateBrowser).toHaveBeenCalledWith('/orders'));
  });

  it('requests and verifies SMS codes across failure and success states', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ error: 'Try later.' }, 429))
      .mockImplementationOnce(() => response({ status: 'OK' }))
      .mockImplementationOnce(() => response({ customer: { id: 'customer_1' } }));
    vi.stubGlobal('fetch', fetch);
    render(<SmsLoginPageClient />);
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '+15555550100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect((await screen.findByRole('status')).textContent).toContain('Try later.');
    fireEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByLabelText('Verification code')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Verification code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify code' }));
    await waitFor(() => expect(navigateBrowser).toHaveBeenCalledWith('/orders'));
  });

  it('reports registration errors, requests email and SMS registration, then creates an account', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ error: 'Already registered.' }, 409))
      .mockImplementationOnce(() => response({ status: 'OK' }))
      .mockImplementationOnce(() => response({ customer: { id: 'customer_1' } }));
    vi.stubGlobal('fetch', fetch);
    render(<RegisterPageClient />);
    fireEvent.change(screen.getByLabelText('Email or phone'), { target: { value: 'test@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }));
    expect((await screen.findByRole('status')).textContent).toContain('Already registered.');
    fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }));
    expect(await screen.findByLabelText('Verification code')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Verification code'), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Test Customer' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(navigateBrowser).toHaveBeenCalledWith('/orders'));
    expect(fetch.mock.calls[1]?.[1]?.body).toContain('"mode":"email"');
    cleanup();
    fetch.mockReset().mockImplementationOnce(() => response({ status: 'OK' }));
    render(<RegisterPageClient />);
    fireEvent.change(screen.getByLabelText('Email or phone'), { target: { value: '+15555550100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }));
    await screen.findByLabelText('Verification code');
    expect(fetch.mock.calls[0]?.[1]?.body).toContain('"mode":"sms"');
  });

  it('loads order history and all account panels including error states', async () => {
    const order = { id: 'order_1', public_id: 'order_public', status: 'created', created_at: '2026-01-01T00:00:00Z', total: 1000, currency: 'USD' };
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ orders: [order] }))
      .mockImplementationOnce(() => response({ customer: { id: 'customer_1', name: 'Ada', email: 'ada@example.com' } }))
      .mockImplementationOnce(() => response({ orders: [order] }))
      .mockImplementationOnce(() => response({ places: [{ id: 'place_1', name: 'Home', street1: '1 Main', city: 'Town' }] }))
      .mockImplementationOnce(() => response({ customer: { id: 'customer_1', name: 'Ada Lovelace', email: 'ada@example.com', phone: '+15555550100' } }))
      .mockImplementationOnce(() => response({}, 500));
    vi.stubGlobal('fetch', fetch);
    render(<OrdersPageClient />);
    expect(await screen.findByText('order_public')).toBeTruthy();
    cleanup();
    render(<AccountDashboardClient />);
    expect(await screen.findByText(/Welcome back, Ada/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Orders' }));
    expect(screen.getByText('order_public')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Addresses' }));
    expect(screen.getByText('1 Main, Town')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
    expect((within(screen.getByRole('heading', { name: 'Profile' }).closest('.account-panel')!).getByLabelText('Email') as HTMLInputElement).value).toBe('ada@example.com');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada Lovelace' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada.lovelace@example.com' } });
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+15555550100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect((await screen.findByRole('status')).textContent).toContain('Profile updated.');
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('Unable to sign out.')).toBeTruthy();
  });

  it('renders empty account states, profile fallbacks, successful logout, and the interactive error boundary', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ customer: null }))
      .mockImplementationOnce(() => response({ orders: [] }))
      .mockImplementationOnce(() => response({ places: [] }))
      .mockImplementationOnce(() => response({ ok: true }));
    vi.stubGlobal('fetch', fetch);
    render(<AccountDashboardClient initialCustomer={{ id: 'customer_1' }} />);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    fireEvent.click(screen.getByRole('button', { name: 'Orders' }));
    expect(screen.getByText('No orders yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Addresses' }));
    expect(screen.getByText('No saved addresses')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(navigateBrowser).toHaveBeenCalledWith('/login'));
    cleanup();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const reset = vi.fn();
    render(<ErrorPage error={Object.assign(new Error('failed'), { digest: 'digest_1' })} reset={reset} />);
    await waitFor(() => expect(error).toHaveBeenCalledWith('[storefront-web] page request failed', { digest: 'digest_1', name: 'Error' }));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reset).toHaveBeenCalled();
  });

  it('renders account API errors and minimal order/address fallback values', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ customer: { id: 'customer_1' } }))
      .mockImplementationOnce(() => response({ orders: [{ id: 'minimal_order' }], error: 'Orders unavailable.' }))
      .mockImplementationOnce(() => response({ places: [{ id: 'raw_place', address: 'Raw address' }, { id: 'empty_place' }], error: 'Places unavailable.' }));
    vi.stubGlobal('fetch', fetch);
    render(<AccountDashboardClient />);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    fireEvent.click(screen.getByRole('button', { name: 'Orders' }));
    expect(screen.getByText('Orders unavailable.')).toBeTruthy();
    expect(screen.getByText(/Pending/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Addresses' }));
    expect(screen.getByText('Places unavailable.')).toBeTruthy();
    expect(screen.getAllByText('Raw address').length).toBeGreaterThan(0);
    expect(screen.getByText('Saved address')).toBeTruthy();
    expect(screen.getByText('Address details unavailable')).toBeTruthy();
  });

  it('guards concurrent profile saves and reports bounded and unknown failures', async () => {
    let resolveUpdate!: (value: Response) => void;
    const pendingUpdate = new Promise<Response>((resolve) => { resolveUpdate = resolve; });
    const fetch = vi.fn()
      .mockImplementationOnce(() => response({ customer: { id: 'customer_1', name: 'Ada', email: 'ada@example.com' } }))
      .mockImplementationOnce(() => response({ orders: [] }))
      .mockImplementationOnce(() => response({ places: [] }))
      .mockImplementationOnce(() => pendingUpdate)
      .mockImplementationOnce(() => Promise.reject('network failure'));
    vi.stubGlobal('fetch', fetch);
    render(<AccountDashboardClient />);
    await screen.findByText(/Welcome back, Ada/);
    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
    const form = screen.getByRole('button', { name: 'Save profile' }).closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(fetch).toHaveBeenCalledTimes(4);
    resolveUpdate(Response.json({}, { status: 500 }));
    expect((await screen.findByRole('status')).textContent).toContain('Unable to update your profile.');
    fireEvent.submit(form);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(5));
    expect((await screen.findByRole('status')).textContent).toContain('Unable to update your profile.');

    cleanup();
    vi.stubGlobal('fetch', vi.fn()
      .mockImplementationOnce(() => response({ customer: null }))
      .mockImplementationOnce(() => response({ orders: [] }))
      .mockImplementationOnce(() => response({ places: [] })));
    render(<AccountDashboardClient />);
    await waitFor(() => expect(screen.getByText('Your account')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
    expect(screen.getByText('Customer details are unavailable.')).toBeTruthy();
  });
});
