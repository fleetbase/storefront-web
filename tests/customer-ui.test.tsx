import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AccountDashboardClient } from '@/features/customer/account-dashboard-client';
import { LoginPageClient } from '@/features/customer/login-page-client';
import { SmsLoginPageClient } from '@/features/customer/sms-login-page-client';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn()
  }),
  useSearchParams: () => new URLSearchParams()
}));

describe('customer auth and account UI', () => {
  it('renders password login as the focused default auth page', () => {
    const html = renderToStaticMarkup(<LoginPageClient />);

    expect(html).toContain('Sign in');
    expect(html).toContain('Password');
    expect(html).toContain('Login via SMS');
    expect(html).not.toContain('Verification code');
  });

  it('renders SMS login as a separate phone-first flow', () => {
    const html = renderToStaticMarkup(<SmsLoginPageClient />);

    expect(html).toContain('Login via SMS');
    expect(html).toContain('Phone number');
    expect(html).not.toContain('Password');
    expect(html).not.toContain('Verification code');
  });

  it('renders account dashboard tabs instead of login forms', () => {
    const html = renderToStaticMarkup(<AccountDashboardClient initialCustomer={{ id: 'customer_1', email: 'test@example.com' }} />);

    expect(html).toContain('Your account');
    expect(html).toContain('Overview');
    expect(html).toContain('Orders');
    expect(html).toContain('Addresses');
    expect(html).toContain('Profile');
    expect(html).not.toContain('Password sign in');
  });
});
