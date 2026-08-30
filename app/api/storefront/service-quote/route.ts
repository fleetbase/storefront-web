import { NextResponse } from 'next/server';
import { getServiceQuoteFromCart } from '@/lib/fleetbase/storefront';
import { apiError, readJsonBody } from '@/lib/api';
import { serviceQuoteInputSchema } from '@/lib/contracts';

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request, serviceQuoteInputSchema);
    const quote = await getServiceQuoteFromCart({
      origin: body.origin,
      destination: body.destination,
      cart: body.cart,
      config: 'storefront'
    });
    return NextResponse.json({ quote });
  } catch (error) {
    return apiError(error, 'Unable to fetch service quote.');
  }
}
