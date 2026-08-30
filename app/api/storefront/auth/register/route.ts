import { NextResponse } from 'next/server';
import { createCustomer, requestCustomerCreationCode } from '@/lib/fleetbase/storefront';
import { setCustomerCookies } from '@/lib/customer-session';
import { sessionCookieOptions } from '@/lib/runtime';
import { apiError, getRequestIp, readJsonBody } from '@/lib/api';
import { registrationInputSchema } from '@/lib/contracts';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const rateLimit = await checkRateLimit({ namespace: 'auth-register', identifier: getRequestIp(request), limit: 8, windowMs: 15 * 60_000 });
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: 'Too many registration attempts. Try again later.' }, { status: 429, headers: rateLimitHeaders(rateLimit) });
    }

    const body = await readJsonBody(request, registrationInputSchema);

    if (!('code' in body)) {
      const result = await requestCustomerCreationCode(body.identity, body.mode);
      return NextResponse.json(result, { headers: rateLimitHeaders(rateLimit) });
    }

    const customer = await createCustomer(body);
    const response = NextResponse.json({ customer: { ...customer, token: undefined } }, { headers: rateLimitHeaders(rateLimit) });
    response.cookies.set('customer_token', customer.token, sessionCookieOptions());
    setCustomerCookies(response, customer);
    return response;
  } catch (error) {
    return apiError(error, 'Unable to create account.', 400);
  }
}
