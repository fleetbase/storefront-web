import { NextResponse } from 'next/server';
import { getCustomerPlaces } from '@/lib/fleetbase/storefront';
import { apiError } from '@/lib/api';

export async function GET() {
  try {
    const places = await getCustomerPlaces();
    return NextResponse.json({ places });
  } catch (error) {
    return apiError(error, 'Sign in to view saved addresses.', 401);
  }
}
