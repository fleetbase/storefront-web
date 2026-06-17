import { Suspense } from 'react';
import { LoginPageClient } from '@/features/customer/login-page-client';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageClient />
    </Suspense>
  );
}
