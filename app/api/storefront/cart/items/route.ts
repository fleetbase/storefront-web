import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { addCartItem, getCart, removeCartItem, updateCartItem } from '@/lib/fleetbase/storefront';
import { sessionCookieOptions } from '@/lib/runtime';
import { apiError, readJsonBody } from '@/lib/api';
import { cartItemDeleteSchema, cartItemInputSchema, cartItemUpdateSchema } from '@/lib/contracts';

async function resolveCartId() {
  const cookieStore = await cookies();
  const cartId = cookieStore.get('cart_id')?.value;
  if (cartId) {
    return cartId;
  }
  const cart = await getCart();
  return cart.id;
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request, cartItemInputSchema);
    const cartId = await resolveCartId();
    const cart = await addCartItem(cartId, body.productId, {
      quantity: body.quantity,
      variants: body.variants,
      addons: body.addons,
      store_location: body.store_location,
      store: body.store
    });
    const response = NextResponse.json({ cart });
    response.cookies.set('cart_id', cart.id, sessionCookieOptions());
    return response;
  } catch (error) {
    return apiError(error, 'Unable to add item.');
  }
}

export async function PUT(request: Request) {
  try {
    const body = await readJsonBody(request, cartItemUpdateSchema);
    const cartId = await resolveCartId();
    const cart = await updateCartItem(cartId, body.lineItemId, { quantity: body.quantity, variants: body.variants, addons: body.addons });
    return NextResponse.json({ cart });
  } catch (error) {
    return apiError(error, 'Unable to update item.');
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await readJsonBody(request, cartItemDeleteSchema);
    const cartId = await resolveCartId();
    const cart = await removeCartItem(cartId, body.lineItemId);
    return NextResponse.json({ cart });
  } catch (error) {
    return apiError(error, 'Unable to remove item.');
  }
}
