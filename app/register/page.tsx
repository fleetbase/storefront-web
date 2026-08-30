import { Suspense } from 'react';
import { RegisterPageClient } from '@/features/customer/register-page-client';

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterPageClient />
    </Suspense>
  );
}
