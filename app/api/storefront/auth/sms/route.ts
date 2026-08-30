import { NextResponse } from 'next/server';
import { requestSmsLogin, verifyCustomerCode } from '@/lib/fleetbase/storefront';
import { sessionCookieOptions } from '@/lib/runtime';
import { setCustomerCookies } from '@/lib/customer-session';
import { apiError, getRequestIp, readJsonBody } from '@/lib/api';
import { smsInputSchema } from '@/lib/contracts';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const rateLimit = await checkRateLimit({ namespace: 'auth-sms', identifier: getRequestIp(request), limit: 8, windowMs: 15 * 60_000 });
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: 'Too many verification attempts. Try again later.' }, { status: 429, headers: rateLimitHeaders(rateLimit) });
    }

    const body = await readJsonBody(request, smsInputSchema);
    if ('code' in body) {
      const customer = await verifyCustomerCode(body.phone, body.code);
      const response = NextResponse.json({ customer: { ...customer, token: undefined } }, { headers: rateLimitHeaders(rateLimit) });
      response.cookies.set('customer_token', customer.token, sessionCookieOptions());
      setCustomerCookies(response, customer);
      return response;
    }
    const result = await requestSmsLogin(body.phone);
    return NextResponse.json(result, { headers: rateLimitHeaders(rateLimit) });
  } catch (error) {
    return apiError(error, 'Unable to process SMS sign-in.', 400);
  }
}
