import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slot } from '@/components/plugin-slot';
import { runAfterOrderPlacedHooks, runBeforeCheckoutCaptureHooks } from '@/plugins/registry';
import config from '@/storefront.config';

describe('plugin registry', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('renders registered slot components', () => {
    const html = renderToStaticMarkup(<Slot name="Checkout.paymentMethods" />);

    expect(html).toContain('Secure card payments');
  });

  it('runs checkout hooks in registration order', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const payload = { token: 'checkout_test' };

    await expect(runBeforeCheckoutCaptureHooks(payload)).resolves.toBe(payload);
    await runAfterOrderPlacedHooks({ id: 'order_test' });

    expect(info).toHaveBeenCalledWith('[storefront-web] order placed', { event: 'order.placed', orderId: 'order_test', status: undefined });
  });

  it('posts analytics events to a configured webhook', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    vi.stubEnv('STOREFRONT_ANALYTICS_WEBHOOK_URL', 'https://analytics.example.com/events');

    await runAfterOrderPlacedHooks({ id: 'order_test' });

    expect(fetch).toHaveBeenCalledWith(
      'https://analytics.example.com/events',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ event: 'order.placed', orderId: 'order_test' })
      })
    );
  });

  it('renders optional message plugins and isolates throwing custom hooks', async () => {
    vi.stubEnv('NEXT_PUBLIC_CHECKOUT_MESSAGE', 'Delivery terms apply');
    vi.stubEnv('NEXT_PUBLIC_PROMO_BANNER', 'Weekend sale');
    expect(renderToStaticMarkup(<Slot name="Checkout.paymentMethods" />)).toContain('Delivery terms apply');
    expect(renderToStaticMarkup(<Slot name="Header.before" />)).toContain('Weekend sale');
    const custom = {
      id: 'failure-fixture', name: 'Failure fixture',
      serverHooks: {
        beforeCheckoutCapture: vi.fn(async (payload: unknown) => ({ payload })),
        afterOrderPlaced: vi.fn(async () => { throw 'non-error'; })
      }
    };
    config.plugins.push(custom);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await expect(runBeforeCheckoutCaptureHooks('input')).resolves.toEqual({ payload: 'input' });
      await expect(runAfterOrderPlacedHooks({ id: 'order_1' })).resolves.toContainEqual({ pluginId: 'failure-fixture', message: 'Hook failed.' });
      expect(error).toHaveBeenCalledWith('[storefront-web] afterOrderPlaced hook failed: failure-fixture');
    } finally {
      config.plugins.pop();
    }
  });

  it('rejects duplicate IDs, runs transport hooks, reports Error failures, and fails closed on webhook errors', async () => {
    const registry = await import('@/plugins/registry');
    const duplicate = config.plugins[0]!;
    config.plugins.push(duplicate);
    try {
      expect(() => registry.getPlugins()).toThrow('Duplicate Storefront plugin id');
    } finally {
      config.plugins.pop();
    }

    const requestHook = vi.fn(async (request: Request) => new Request(request, { headers: { 'x-hook': 'yes' } }));
    const responseHook = vi.fn(async () => new Response('hooked', { status: 201 }));
    const failure = {
      id: 'transport-fixture', name: 'Transport fixture',
      serverHooks: {
        beforeFleetbaseRequest: requestHook,
        afterFleetbaseResponse: responseHook,
        afterOrderPlaced: vi.fn(async () => { throw new Error('fixture failed'); })
      }
    };
    config.plugins.push(failure);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect((await registry.runBeforeFleetbaseRequestHooks(new Request('https://api.test'))).headers.get('x-hook')).toBe('yes');
      expect((await registry.runAfterFleetbaseResponseHooks(new Response())).status).toBe(201);
      await expect(registry.runAfterOrderPlacedHooks({})).resolves.toContainEqual({ pluginId: 'transport-fixture', message: 'fixture failed' });
    } finally {
      config.plugins.pop();
    }

    vi.stubEnv('STOREFRONT_ANALYTICS_WEBHOOK_URL', 'https://analytics.example.com/events');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    await expect(runAfterOrderPlacedHooks(null)).resolves.toContainEqual({ pluginId: 'analytics', message: 'Analytics webhook returned 500.' });
  });
});
