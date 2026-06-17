import { cookies } from 'next/headers';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { OrdersPageClient } from '@/features/customer/orders-page-client';

export default async function OrdersPage() {
  const authenticated = Boolean((await cookies()).get('customer_token')?.value);

  if (!authenticated) {
    return <SignInPrompt title="Sign in to view your orders" next="/orders" />;
  }

  return <OrdersPageClient />;
}
