import { NextResponse } from 'next/server';
import { createCustomer, requestCustomerCreationCode } from '@/lib/fleetbase/storefront';
import { setCustomerCookies } from '@/lib/customer-session';
import { sessionCookieOptions } from '@/lib/runtime';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body.code) {
      const result = await requestCustomerCreationCode({
        identity: body.identity,
        mode: body.mode ?? 'email'
      });
      return NextResponse.json(result);
    }

    const result = await createCustomer(body);
    const response = NextResponse.json({ customer: result.customer });
    response.cookies.set('customer_token', result.token, sessionCookieOptions());
    setCustomerCookies(response, result.customer);
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to create account.' }, { status: 400 });
  }
}
