import { NextResponse } from 'next/server';
import { getCustomerPlaces } from '@/lib/fleetbase/storefront';

export async function GET() {
  try {
    const places = await getCustomerPlaces();
    return NextResponse.json({ places });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Sign in to view saved addresses.' }, { status: 401 });
  }
}
