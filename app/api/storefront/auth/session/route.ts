import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getCustomerPlaces } from '@/lib/fleetbase/storefront';
import { clearCustomerCookies } from '@/lib/customer-session';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_token')?.value;
  const customerId = cookieStore.get('customer_id')?.value ?? null;

  if (!token || !customerId) {
    return NextResponse.json({ authenticated: false, customer: null });
  }

  try {
    await getCustomerPlaces();
  } catch {
    const response = NextResponse.json({ authenticated: false, customer: null }, { status: 401 });
    clearCustomerCookies(response);
    return response;
  }

  return NextResponse.json({
    authenticated: true,
    customer: {
      id: customerId,
      name: cookieStore.get('customer_name')?.value,
      email: cookieStore.get('customer_email')?.value,
      phone: cookieStore.get('customer_phone')?.value
    }
  });
}
