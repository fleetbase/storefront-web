import { cookies, headers } from 'next/headers';
import { requireEnv } from '@/lib/config';
import { parseJsonResponse } from '@/lib/http';
import type { ZodType } from 'zod';
import { runAfterFleetbaseResponseHooks, runBeforeFleetbaseRequestHooks } from '@/plugins/registry';

type FleetbaseRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, unknown>;
  body?: unknown;
  customerToken?: string | null;
  authenticated?: boolean;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
  timeoutMs?: number;
  schema?: ZodType<unknown>;
};

function endpoint(path: string, query?: Record<string, unknown>) {
  const host = process.env.FLEETBASE_HOST ?? 'https://api.fleetbase.io';
  const url = new URL(`/storefront/v1/${path.replace(/^\//, '')}`, host);

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
}

export async function getCustomerTokenFromCookies() {
  return (await cookies()).get('customer_token')?.value ?? null;
}

async function getLocale() {
  return (await headers()).get('accept-language')?.split(',')[0] ?? process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'en';
}

export async function storefrontRequest<T>(path: string, options: FleetbaseRequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const customerToken = options.customerToken === undefined && options.authenticated ? await getCustomerTokenFromCookies() : options.customerToken;
  const requestId = (await headers()).get('x-request-id') ?? crypto.randomUUID();
  const requestHeaders: Record<string, string> = {
    Authorization: `Bearer ${requireEnv('STOREFRONT_KEY')}`,
    'Accept-Language': await getLocale(),
    Accept: 'application/json',
    'X-Request-ID': requestId
  };

  if (customerToken) {
    requestHeaders['Customer-Token'] = customerToken;
  }

  if (options.body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const fetchOptions: RequestInit & { next?: NextFetchRequestConfig } = {
    method,
    headers: requestHeaders,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(options.timeoutMs ?? Number(process.env.FLEETBASE_REQUEST_TIMEOUT_MS ?? 10_000))
  };

  if (options.cache) {
    fetchOptions.cache = options.cache;
  } else if (options.next) {
    fetchOptions.next = options.next;
  } else {
    fetchOptions.cache = 'no-store';
  }

  const request = await runBeforeFleetbaseRequestHooks(new Request(endpoint(path, options.query), fetchOptions));
  const response = await runAfterFleetbaseResponseHooks(await fetch(request));
  const payload = await parseJsonResponse<T>(response);

  return options.schema ? options.schema.parse(payload) as T : payload;
}
