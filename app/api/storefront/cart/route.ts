import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { emptyCart, getCart } from '@/lib/fleetbase/storefront';
import { sessionCookieOptions } from '@/lib/runtime';
import { apiError } from '@/lib/api';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get('cart_id')?.value;
    const cart = await getCart(cartId);
    const response = NextResponse.json({ cart });
    if (cart?.id) {
      response.cookies.set('cart_id', cart.id, sessionCookieOptions());
    }
    return response;
  } catch (error) {
    return apiError(error, 'Unable to load cart.');
  }
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get('cart_id')?.value;
    if (!cartId) return NextResponse.json({ cart: null });
    const cart = await emptyCart(cartId);
    return NextResponse.json({ cart });
  } catch (error) {
    return apiError(error, 'Unable to empty cart.');
  }
}
