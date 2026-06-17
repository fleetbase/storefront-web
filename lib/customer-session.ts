import type { NextResponse } from 'next/server';
import type { Customer } from '@/lib/types';
import { sessionCookieOptions } from '@/lib/runtime';

export function setCustomerCookies(response: NextResponse, customer?: Customer | null) {
  if (!customer?.id) {
    return;
  }

  const options = sessionCookieOptions();
  response.cookies.set('customer_id', customer.id, options);

  if (customer.name) {
    response.cookies.set('customer_name', customer.name, options);
  }

  if (customer.email) {
    response.cookies.set('customer_email', customer.email, options);
  }

  if (customer.phone) {
    response.cookies.set('customer_phone', customer.phone, options);
  }
}
