import { NextResponse } from 'next/server';
import { getCustomerOrders } from '@/lib/fleetbase/storefront';
import { apiError } from '@/lib/api';

export async function GET(request: Request) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const orders = await getCustomerOrders({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? 25,
      sort: searchParams.get('sort') ?? 'created_at',
      query: searchParams.get('query') ?? undefined
    });
    return NextResponse.json({ orders });
  } catch (error) {
    return apiError(error, 'Sign in to view orders.', 401);
  }
}
