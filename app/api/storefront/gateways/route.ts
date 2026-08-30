import { NextResponse } from 'next/server';
import { getGateways } from '@/lib/fleetbase/storefront';
import { apiError } from '@/lib/api';

export async function GET() {
  try {
    const gateways = await getGateways();
    return NextResponse.json({ gateways });
  } catch (error) {
    return apiError(error, 'Unable to load payment methods.');
  }
}
