'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Customer } from '@/lib/types';

export function AccountPageClient() {
  const [authenticated, setAuthenticated] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [smsRequested, setSmsRequested] = useState(false);

  useEffect(() => {
    fetch('/api/storefront/auth/session')
      .then((response) => response.json())
      .then((payload) => {
        setAuthenticated(Boolean(payload.authenticated));
        setCustomer(payload.customer ?? null);
      });
  }, []);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch('/api/storefront/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity, password })
    });
    const payload = await response.json();
    if (response.ok) {
      setAuthenticated(true);
      setCustomer(payload.customer ?? null);
    }
    setStatus(response.ok ? `Signed in as ${payload.customer?.name ?? payload.customer?.email ?? identity}` : payload.error);
  }

  async function requestSms(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch('/api/storefront/auth/sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    const payload = await response.json();
    setSmsRequested(response.ok);
    setStatus(response.ok ? 'Verification code sent.' : payload.error);
  }

  async function verifySms(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch('/api/storefront/auth/sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code })
    });
    const payload = await response.json();
    if (response.ok) {
      setAuthenticated(true);
      setCustomer(payload.customer ?? null);
    }
    setStatus(response.ok ? `Signed in as ${payload.customer?.name ?? payload.customer?.phone ?? phone}` : payload.error);
  }

  async function logout() {
    const response = await fetch('/api/storefront/auth/logout', { method: 'POST' });
    if (response.ok) {
      setAuthenticated(false);
      setCustomer(null);
    }
    setStatus(response.ok ? 'Signed out.' : 'Unable to sign out.');
  }

  return (
    <section className="container two-column" style={{ padding: '32px 0 56px' }}>
      <div className="stack">
        <div>
          <h1>Account</h1>
          <p className="muted">Sign in to view order history and saved checkout details.</p>
        </div>
        {authenticated && (
          <section className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, background: 'var(--surface)' }}>
            <h2 style={{ margin: 0 }}>Signed in</h2>
            <p className="muted" style={{ margin: 0 }}>
              {customer?.name ?? customer?.email ?? customer?.phone ?? customer?.id ?? 'Your customer session is active.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link className="button" href="/orders">View orders</Link>
              <button className="button secondary" onClick={logout}>Sign out</button>
            </div>
          </section>
        )}
        <form onSubmit={login} className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
          <h2 style={{ margin: 0 }}>Password sign in</h2>
          <label className="stack" style={{ gap: 8 }}>
            <strong>Email or phone</strong>
            <input className="field" value={identity} onChange={(event) => setIdentity(event.target.value)} />
          </label>
          <label className="stack" style={{ gap: 8 }}>
            <strong>Password</strong>
            <input className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <button className="button">Sign in</button>
        </form>
      </div>
      <aside className="stack">
        <form onSubmit={smsRequested ? verifySms : requestSms} className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
          <h2 style={{ margin: 0 }}>SMS sign in</h2>
          <label className="stack" style={{ gap: 8 }}>
            <strong>Phone number</strong>
            <input className="field" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </label>
          {smsRequested && (
            <label className="stack" style={{ gap: 8 }}>
              <strong>Verification code</strong>
              <input className="field" value={code} onChange={(event) => setCode(event.target.value)} />
            </label>
          )}
          <button className="button">{smsRequested ? 'Verify code' : 'Send code'}</button>
        </form>
        {!authenticated && <button className="button secondary" onClick={logout}>Clear session</button>}
        {status && <p className="muted" role="status">{status}</p>}
      </aside>
    </section>
  );
}
