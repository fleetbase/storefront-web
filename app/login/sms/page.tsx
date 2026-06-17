import { Suspense } from 'react';
import { SmsLoginPageClient } from '@/features/customer/sms-login-page-client';

export default function SmsLoginPage() {
  return (
    <Suspense>
      <SmsLoginPageClient />
    </Suspense>
  );
}
