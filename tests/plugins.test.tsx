import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slot } from '@/components/plugin-slot';
import { runAfterOrderPlacedHooks, runBeforeCheckoutCaptureHooks } from '@/plugins/registry';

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

    expect(info).toHaveBeenCalledWith('[storefront-web] order placed', { id: 'order_test' });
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
        body: JSON.stringify({ event: 'order.placed', order: { id: 'order_test' } })
      })
    );
  });
});
