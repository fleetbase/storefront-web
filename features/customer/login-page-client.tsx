'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { useState } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { StatusMessage } from '@/components/auth/status-message';
import { navigateBrowser, safeRedirectPath } from '@/lib/navigation';

export function LoginPageClient() {
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get('next'));
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus(null);
    const response = await fetch('/api/storefront/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity, password })
    });
    const payload = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(payload.error ?? 'Unable to sign in.');
      return;
    }

    navigateBrowser(next);
  }

  return (
    <AuthShell
      title="Sign in"
      description="Access your orders, addresses, and saved checkout details."
      footer={<span>New customer? <Link href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></span>}
    >
      <form onSubmit={login} className="stack">
        <label className="stack" style={{ gap: 8 }}>
          <strong>Email or phone</strong>
          <input className="field" autoComplete="username" required value={identity} onChange={(event) => setIdentity(event.target.value)} />
        </label>
        <label className="stack" style={{ gap: 8 }}>
          <strong>Password</strong>
          <input className="field" autoComplete="current-password" required type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <button className="button" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        <StatusMessage message={status} tone="error" />
      </form>
      <div className="auth-actions">
        <Link className="button secondary" href={`/login/sms?next=${encodeURIComponent(next)}`}>Login via SMS</Link>
        <Link className="button ghost" href="/">Continue shopping</Link>
      </div>
    </AuthShell>
  );
}
