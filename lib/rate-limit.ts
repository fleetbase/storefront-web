type LimitState = { count: number; resetAt: number };
type RateLimitOptions = { namespace: string; identifier: string; limit: number; windowMs: number };

const memoryStore = new Map<string, LimitState>();

function memoryRateLimit({ namespace, identifier, limit, windowMs }: RateLimitOptions, now = Date.now()) {
  const key = `${namespace}:${identifier}`;
  const current = memoryStore.get(key);
  const state = !current || current.resetAt <= now ? { count: 0, resetAt: now + windowMs } : current;
  state.count += 1;
  memoryStore.set(key, state);

  return {
    allowed: state.count <= limit,
    limit,
    remaining: Math.max(0, limit - state.count),
    resetAt: state.resetAt
  };
}

export async function checkRateLimit(options: RateLimitOptions) {
  const endpoint = process.env.RATE_LIMIT_REST_URL;
  const token = process.env.RATE_LIMIT_REST_TOKEN;

  if (!endpoint || !token) {
    return memoryRateLimit(options);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
    cache: 'no-store',
    signal: AbortSignal.timeout(3_000)
  });

  if (!response.ok) {
    throw new Error('The configured rate limit service is unavailable.');
  }

  const result = await response.json() as { allowed: boolean; remaining?: number; resetAt?: number };
  return { allowed: result.allowed, limit: options.limit, remaining: result.remaining ?? 0, resetAt: result.resetAt ?? Date.now() + options.windowMs };
}

export function rateLimitHeaders(result: Awaited<ReturnType<typeof checkRateLimit>>) {
  return {
    'RateLimit-Limit': String(result.limit),
    'RateLimit-Remaining': String(result.remaining),
    'RateLimit-Reset': String(Math.ceil(result.resetAt / 1000))
  };
}

export function resetMemoryRateLimits() {
  memoryStore.clear();
}
