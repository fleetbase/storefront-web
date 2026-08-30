import { NextResponse } from 'next/server';
import { clearCustomerCookies } from '@/lib/customer-session';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearCustomerCookies(response);
  return response;
}
