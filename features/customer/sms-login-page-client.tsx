'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { useState } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { StatusMessage } from '@/components/auth/status-message';
import { navigateBrowser, safeRedirectPath } from '@/lib/navigation';

export function SmsLoginPageClient() {
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get('next'));
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [requested, setRequested] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus(null);
    const response = await fetch('/api/storefront/auth/sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requested ? { phone, code } : { phone })
    });
    const payload = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(payload.error ?? 'Unable to process SMS login.');
      return;
    }

    if (!requested) {
      setRequested(true);
      setStatus('Verification code sent.');
      return;
    }

    navigateBrowser(next);
  }

  return (
    <AuthShell
      title="Login via SMS"
      description={requested ? 'Enter the verification code sent to your phone.' : 'We will send a one-time code to your phone.'}
      footer={<span>Prefer password? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in with password</Link></span>}
    >
      <form onSubmit={submit} className="stack">
        <label className="stack" style={{ gap: 8 }}>
          <strong>Phone number</strong>
          <input className="field" autoComplete="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} disabled={requested} />
        </label>
        {requested && (
          <label className="stack" style={{ gap: 8 }}>
            <strong>Verification code</strong>
            <input className="field" inputMode="numeric" required value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
        )}
        <button className="button" disabled={loading}>{loading ? 'Please wait...' : requested ? 'Verify code' : 'Send code'}</button>
        <StatusMessage message={status} tone={requested && status === 'Verification code sent.' ? 'success' : 'error'} />
      </form>
    </AuthShell>
  );
}
