import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { beforeCheckout } from '@/lib/fleetbase/storefront';
import { apiError, readJsonBody } from '@/lib/api';
import { checkoutPrepareInputSchema } from '@/lib/contracts';

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request, checkoutPrepareInputSchema);
    const customerId = (await cookies()).get('customer_id')?.value;
    if (!customerId) {
      return NextResponse.json({ error: 'Sign in before checkout.' }, { status: 401 });
    }
    const checkout = await beforeCheckout({
      gateway: body.gateway,
      customer: customerId,
      cart: body.cart,
      service_quote: body.service_quote,
      pickup: body.pickup,
      tip: body.tip,
      delivery_tip: body.delivery_tip,
      cash: body.cash
    });
    return NextResponse.json(checkout);
  } catch (error) {
    return apiError(error, 'Unable to prepare checkout.');
  }
}
