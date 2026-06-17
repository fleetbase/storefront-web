import { NextResponse } from 'next/server';
import { getCustomerOrder } from '@/lib/fleetbase/storefront';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await getCustomerOrder(id);
    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load order.' }, { status: 404 });
  }
}
