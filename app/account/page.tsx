import { cookies } from 'next/headers';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { AccountDashboardClient } from '@/features/customer/account-dashboard-client';

export default async function AccountPage() {
  const cookieStore = await cookies();
  const authenticated = Boolean(cookieStore.get('customer_token')?.value);

  if (!authenticated) {
    return <SignInPrompt title="Sign in to view your account" next="/account" />;
  }

  return (
    <AccountDashboardClient
      initialCustomer={{
        id: cookieStore.get('customer_id')?.value ?? '',
        name: cookieStore.get('customer_name')?.value,
        email: cookieStore.get('customer_email')?.value,
        phone: cookieStore.get('customer_phone')?.value
      }}
    />
  );
}
