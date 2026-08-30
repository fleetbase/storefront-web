'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { useState } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { StatusMessage } from '@/components/auth/status-message';
import { navigateBrowser, safeRedirectPath } from '@/lib/navigation';

export function RegisterPageClient() {
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get('next'));
  const [identity, setIdentity] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [requested, setRequested] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus(null);
    const response = await fetch('/api/storefront/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requested ? { identity, code, name, password } : { identity, mode: identity.includes('@') ? 'email' : 'sms' })
    });
    const payload = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(payload.error ?? 'Unable to create account.');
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
      title="Create an account"
      description={requested ? 'Finish setup with the verification code we sent.' : 'Create a customer account to save orders and checkout details.'}
      footer={<span>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></span>}
    >
      <form onSubmit={submit} className="stack">
        <label className="stack" style={{ gap: 8 }}>
          <strong>Email or phone</strong>
          <input className="field" autoComplete="username" required value={identity} onChange={(event) => setIdentity(event.target.value)} disabled={requested} />
        </label>
        {requested && (
          <>
            <label className="stack" style={{ gap: 8 }}>
              <strong>Verification code</strong>
              <input className="field" required value={code} onChange={(event) => setCode(event.target.value)} />
            </label>
            <label className="stack" style={{ gap: 8 }}>
              <strong>Name</strong>
              <input className="field" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="stack" style={{ gap: 8 }}>
              <strong>Password</strong>
              <input className="field" autoComplete="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
          </>
        )}
        <button className="button" disabled={loading}>{loading ? 'Please wait...' : requested ? 'Create account' : 'Send verification code'}</button>
        <StatusMessage message={status} tone={requested && status === 'Verification code sent.' ? 'success' : 'error'} />
      </form>
    </AuthShell>
  );
}
