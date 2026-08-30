import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const headerValues = new Map<string, string>();
const cookieValues = new Map<string, string>();

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => ({ get: (name: string) => headerValues.get(name) ?? null })),
  cookies: vi.fn(async () => ({ get: (name: string) => cookieValues.has(name) ? { value: cookieValues.get(name) } : undefined }))
}));

describe('API input and error boundaries', () => {
  it('accepts valid bounded JSON and rejects declared, actual, malformed, and invalid payloads', async () => {
    const { readJsonBody, RequestValidationError } = await import('@/lib/api');
    const schema = z.object({ name: z.string().min(2) });
    await expect(readJsonBody(new Request('https://shop.test', { method: 'POST', body: '{"name":"ok"}' }), schema)).resolves.toEqual({ name: 'ok' });
    await expect(readJsonBody(new Request('https://shop.test', { method: 'POST', headers: { 'content-length': '99' }, body: '{}' }), schema, 5)).rejects.toMatchObject({ status: 413 });
    await expect(readJsonBody(new Request('https://shop.test', { method: 'POST', body: '{"name":"large"}' }), schema, 5)).rejects.toBeInstanceOf(RequestValidationError);
    await expect(readJsonBody(new Request('https://shop.test', { method: 'POST', body: '{' }), schema)).rejects.toThrow('valid JSON');
    await expect(readJsonBody(new Request('https://shop.test', { method: 'POST', body: '{"name":"x"}' }), schema)).rejects.toThrow();
    const issueLessSchema = { safeParse: () => ({ success: false, error: { issues: [] } }) } as unknown as typeof schema;
    await expect(readJsonBody(new Request('https://shop.test', { method: 'POST', body: '{}' }), issueLessSchema)).rejects.toThrow('Request body is invalid.');
  });

  it('enforces delivery quote and customer cookie boundaries', async () => {
    const { checkoutPrepareInputSchema } = await import('@/lib/contracts');
    expect(checkoutPrepareInputSchema.safeParse({ gateway: 'cash', cart: 'cart_1' }).success).toBe(false);
    expect(checkoutPrepareInputSchema.safeParse({ gateway: 'cash', cart: 'cart_1', pickup: true }).success).toBe(true);
    const { setCustomerCookies } = await import('@/lib/customer-session');
    const response = (await import('next/server')).NextResponse.json({ ok: true });
    expect(setCustomerCookies(response)).toBeUndefined();
    setCustomerCookies(response, { id: 'customer_1' });
    expect(response.cookies.get('customer_id')?.value).toBe('customer_1');
  });

  it('normalizes validation, upstream, and unknown failures without leaking upstream text', async () => {
    const { apiError, RequestValidationError } = await import('@/lib/api');
    const { UpstreamError } = await import('@/lib/http');
    const validation = apiError(new RequestValidationError('Bad field.', 422), 'Fallback');
    expect(validation.status).toBe(422);
    expect(await validation.json()).toEqual({ error: 'Bad field.' });
    const upstream = apiError(new UpstreamError(401, 'sensitive upstream response'), 'Unable to authenticate.', 500);
    expect(upstream.status).toBe(401);
    expect(await upstream.json()).toEqual({ error: 'Unable to authenticate.' });
    expect(apiError(new UpstreamError(503, 'secret'), 'Unavailable.', 502).status).toBe(502);
    expect(apiError(new Error('secret'), 'Safe failure.', 500).status).toBe(500);
  });

  it('resolves proxy IP headers in precedence order', async () => {
    const { getRequestIp } = await import('@/lib/api');
    expect(getRequestIp(new Request('https://shop.test', { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8', 'x-real-ip': '9.9.9.9' } }))).toBe('1.2.3.4');
    expect(getRequestIp(new Request('https://shop.test', { headers: { 'x-real-ip': '9.9.9.9' } }))).toBe('9.9.9.9');
    expect(getRequestIp(new Request('https://shop.test'))).toBe('unknown');
  });
});

describe('HTTP response and navigation contracts', () => {
  it('parses success and all supported error envelopes', async () => {
    const { parseJsonResponse, UpstreamError } = await import('@/lib/http');
    await expect(parseJsonResponse(Response.json({ ok: true }))).resolves.toEqual({ ok: true });
    await expect(parseJsonResponse(Response.json({ message: 'message error' }, { status: 400 }))).rejects.toMatchObject({ status: 400, publicMessage: 'message error' });
    await expect(parseJsonResponse(Response.json({ error: 'error envelope' }, { status: 409 }))).rejects.toMatchObject({ publicMessage: 'error envelope' });
    await expect(parseJsonResponse(new Response('not json', { status: 500 }))).rejects.toBeInstanceOf(UpstreamError);
  });

  it('permits relative same-origin paths and rejects external, protocol-relative, backslash, invalid, and empty redirects', async () => {
    const { navigateBrowser, safeRedirectPath } = await import('@/lib/navigation');
    expect(safeRedirectPath('/orders?page=2#latest')).toBe('/orders?page=2#latest');
    expect(safeRedirectPath(null)).toBe('/account');
    expect(safeRedirectPath('https://evil.test')).toBe('/account');
    expect(safeRedirectPath('//evil.test')).toBe('/account');
    expect(safeRedirectPath('/orders\\evil')).toBe('/account');
    expect(safeRedirectPath('/orders\nadmin', '/fallback')).toBe('/fallback');
    const assign = vi.fn();
    navigateBrowser('/orders', { assign });
    expect(assign).toHaveBeenCalledWith('/orders');
  });
});

describe('rate limiting', () => {
  beforeEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    const { resetMemoryRateLimits } = await import('@/lib/rate-limit');
    resetMemoryRateLimits();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('enforces the local fixed window and exposes standard headers', async () => {
    const { checkRateLimit, rateLimitHeaders } = await import('@/lib/rate-limit');
    const options = { namespace: 'login', identifier: 'ip', limit: 1, windowMs: 60_000 };
    const first = await checkRateLimit(options);
    const second = await checkRateLimit(options);
    expect(first.allowed).toBe(true);
    expect(second).toMatchObject({ allowed: false, remaining: 0 });
    expect(rateLimitHeaders(second)).toEqual(expect.objectContaining({ 'RateLimit-Limit': '1', 'RateLimit-Remaining': '0' }));
  });

  it('uses a shared service, defaults omitted counters, and fails closed when unavailable', async () => {
    const { checkRateLimit } = await import('@/lib/rate-limit');
    vi.stubEnv('RATE_LIMIT_REST_URL', 'https://limits.test/check');
    vi.stubEnv('RATE_LIMIT_REST_TOKEN', 'secret');
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ allowed: true })).mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', fetch);
    await expect(checkRateLimit({ namespace: 'sms', identifier: 'ip', limit: 2, windowMs: 10_000 })).resolves.toMatchObject({ allowed: true, remaining: 0 });
    expect(fetch).toHaveBeenCalledWith('https://limits.test/check', expect.objectContaining({ method: 'POST', cache: 'no-store' }));
    await expect(checkRateLimit({ namespace: 'sms', identifier: 'ip', limit: 2, windowMs: 10_000 })).rejects.toThrow('unavailable');
  });
});

describe('runtime and Fleetbase server transport', () => {
  beforeEach(() => { headerValues.clear(); cookieValues.clear(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('validates URLs and production HTTPS while handling invalid image hosts', async () => {
    const { validateServerEnv, getAllowedImageHosts } = await import('@/lib/runtime');
    expect(validateServerEnv({ NODE_ENV: 'production', STOREFRONT_KEY: 'store_x', FLEETBASE_HOST: 'http://api.test', NEXT_PUBLIC_SITE_URL: 'not a url' })).toMatchObject({ ok: false, invalid: ['FLEETBASE_HOST', 'NEXT_PUBLIC_SITE_URL'] });
    expect(getAllowedImageHosts({ FLEETBASE_HOST: 'bad url' })).toEqual(['api.fleetbase.io', 'localhost', '127.0.0.1']);
  });

  it('requires named variables without returning their values in the error', async () => {
    const { requireEnv } = await import('@/lib/config');
    vi.stubEnv('TEST_REQUIRED_VALUE', 'present');
    expect(requireEnv('TEST_REQUIRED_VALUE')).toBe('present');
    expect(() => requireEnv('MISSING_REQUIRED_VALUE')).toThrow('MISSING_REQUIRED_VALUE');
  });

  it('constructs authenticated bounded requests with query, locale, body, and schema parsing', async () => {
    vi.stubEnv('STOREFRONT_KEY', 'store_secret');
    vi.stubEnv('FLEETBASE_HOST', 'https://api.test/base');
    vi.stubEnv('FLEETBASE_REQUEST_TIMEOUT_MS', '2500');
    headerValues.set('accept-language', 'mn-MN,mn;q=0.9');
    headerValues.set('x-request-id', 'request_fixture');
    cookieValues.set('customer_token', 'customer_secret');
    const fetch = vi.fn(async (request: Request) => {
      expect(request.url).toBe('https://api.test/storefront/v1/example?page=2&enabled=false');
      expect(request.method).toBe('POST');
      expect(request.headers.get('Authorization')).toBe('Bearer store_secret');
      expect(request.headers.get('Customer-Token')).toBe('customer_secret');
      expect(request.headers.get('Accept-Language')).toBe('mn-MN');
      expect(request.headers.get('X-Request-ID')).toBe('request_fixture');
      expect(await request.clone().json()).toEqual({ value: 1 });
      return Response.json({ ok: true });
    });
    vi.stubGlobal('fetch', fetch);
    const { storefrontRequest } = await import('@/lib/fleetbase/server');
    await expect(storefrontRequest('example', { method: 'POST', body: { value: 1 }, query: { page: 2, ignored: '', enabled: false, absent: null }, authenticated: true, schema: z.object({ ok: z.literal(true) }) })).resolves.toEqual({ ok: true });
  });

  it('omits customer credentials for public calls and creates default request metadata', async () => {
    vi.stubEnv('STOREFRONT_KEY', 'store_secret');
    const fetch = vi.fn(async (request: Request) => {
      expect(request.headers.has('Customer-Token')).toBe(false);
      expect(request.headers.get('Accept-Language')).toBe('en');
      expect(request.headers.get('X-Request-ID')).toBeTruthy();
      return Response.json({ ok: true });
    });
    vi.stubGlobal('fetch', fetch);
    const { storefrontRequest } = await import('@/lib/fleetbase/server');
    await storefrontRequest('public', { customerToken: null, cache: 'force-cache' });
    await storefrontRequest('public', { next: { revalidate: 1 } });
  });
});
