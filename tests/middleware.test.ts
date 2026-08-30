import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';

describe('security middleware', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('adds production security headers, API cache controls, and private-page indexing controls', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_IMAGE_HOSTS', ' images.test, cdn.test ,, ');
    vi.stubEnv('FLEETBASE_HOST', 'https://fleetbase.test');
    const response = middleware(new NextRequest('https://shop.test/api/storefront/cart'));
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const csp = response.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain('images.test cdn.test');
    expect(csp).toContain('https://fleetbase.test');
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it('allows development evaluation and leaves public pages indexable and cacheable', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IMAGE_HOSTS', '');
    vi.stubEnv('FLEETBASE_HOST', '');
    const response = middleware(new NextRequest('https://shop.test/products/prod_1'));
    expect(response.headers.has('Cache-Control')).toBe(false);
    expect(response.headers.has('X-Robots-Tag')).toBe(false);
    expect(response.headers.get('Content-Security-Policy')).toContain("'unsafe-eval'");
    expect(response.headers.get('Content-Security-Policy')).toContain('https://api.fleetbase.io');
  });

  it('uses the unconfigured image-host default path', () => {
    vi.stubEnv('NODE_ENV', 'test');
    delete process.env.NEXT_PUBLIC_IMAGE_HOSTS;
    expect(middleware(new NextRequest('https://shop.test/')).headers.get('Content-Security-Policy')).toContain("img-src 'self' data: blob: https:");
  });
});
