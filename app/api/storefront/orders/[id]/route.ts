import { NextResponse } from 'next/server';
import { getCustomerOrder } from '@/lib/fleetbase/storefront';
import { apiError } from '@/lib/api';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await getCustomerOrder(id);
    return NextResponse.json({ order });
  } catch (error) {
    return apiError(error, 'Unable to load order.', 404);
  }
}
