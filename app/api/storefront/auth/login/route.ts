import { NextResponse } from 'next/server';
import { loginCustomer } from '@/lib/fleetbase/storefront';
import { sessionCookieOptions } from '@/lib/runtime';
import { setCustomerCookies } from '@/lib/customer-session';
import { apiError, getRequestIp, readJsonBody } from '@/lib/api';
import { loginInputSchema } from '@/lib/contracts';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const rateLimit = await checkRateLimit({ namespace: 'auth-login', identifier: getRequestIp(request), limit: 10, windowMs: 15 * 60_000 });
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: 'Too many sign-in attempts. Try again later.' }, { status: 429, headers: rateLimitHeaders(rateLimit) });
    }

    const body = await readJsonBody(request, loginInputSchema);
    const customer = await loginCustomer(body);
    const response = NextResponse.json({ customer: { ...customer, token: undefined } }, { headers: rateLimitHeaders(rateLimit) });
    response.cookies.set('customer_token', customer.token, sessionCookieOptions());
    setCustomerCookies(response, customer);
    return response;
  } catch (error) {
    return apiError(error, 'Unable to sign in with those credentials.', 401);
  }
}
