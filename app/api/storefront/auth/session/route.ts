import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET() {
  const cookieStore = await cookies();
  const customerId = cookieStore.get('customer_id')?.value ?? null;

  return NextResponse.json({
    authenticated: Boolean(cookieStore.get('customer_token')?.value),
    customer: customerId ? { id: customerId } : null
  });
}
