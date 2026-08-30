import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { apiError, readJsonBody } from '@/lib/api';
import { customerUpdateInputSchema } from '@/lib/contracts';
import { setCustomerCookies } from '@/lib/customer-session';
import { updateCustomer } from '@/lib/fleetbase/storefront';

export async function PATCH(request: Request) {
  try {
    const customerId = (await cookies()).get('customer_id')?.value;
    if (!customerId) {
      return NextResponse.json({ error: 'Sign in to update your profile.' }, { status: 401 });
    }

    const body = await readJsonBody(request, customerUpdateInputSchema);
    const customer = await updateCustomer(customerId, body);
    const response = NextResponse.json({ customer });
    setCustomerCookies(response, customer);
    return response;
  } catch (error) {
    return apiError(error, 'Unable to update your profile.');
  }
}
