import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api';
import { getStoreLocations } from '@/lib/fleetbase/storefront';

export async function GET(request: Request) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const locations = await getStoreLocations({
      with_store: true,
      limit: Math.min(Number(searchParams.get('limit') ?? 100), 100)
    });
    return NextResponse.json({ locations });
  } catch (error) {
    return apiError(error, 'Unable to load store locations.');
  }
}
