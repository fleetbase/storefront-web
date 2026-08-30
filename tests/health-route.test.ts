import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';

describe('health route', () => {
  it('reports configured service health', async () => {
    const previousKey = process.env.STOREFRONT_KEY;
    const previousHost = process.env.FLEETBASE_HOST;
    const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.STOREFRONT_KEY = 'store_test';
    process.env.FLEETBASE_HOST = 'https://api.example.com';
    process.env.NEXT_PUBLIC_SITE_URL = 'https://shop.example.com';

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      ok: true,
      service: 'storefront-web'
    });
    expect(payload).not.toHaveProperty('fleetbaseHost');

    process.env.STOREFRONT_KEY = previousKey;
    process.env.FLEETBASE_HOST = previousHost;
    process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
  });

  it('reports unhealthy service configuration without exposing values', async () => {
    const previousKey = process.env.STOREFRONT_KEY;
    delete process.env.STOREFRONT_KEY;
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ ok: false, missing: expect.arrayContaining(['STOREFRONT_KEY']) });
    process.env.STOREFRONT_KEY = previousKey;
  });
});
