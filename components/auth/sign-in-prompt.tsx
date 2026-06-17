import Link from 'next/link';
import React from 'react';

export function SignInPrompt({ title = 'Sign in to continue', next = '/account' }: { title?: string; next?: string }) {
  return (
    <section className="container" style={{ padding: '48px 0 72px', maxWidth: 620 }}>
      <div className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 24, background: '#fff' }}>
        <div>
          <h1>{title}</h1>
          <p className="muted">Access your orders, saved addresses, and checkout details with your customer account.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="button" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>
          <Link className="button secondary" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link>
        </div>
      </div>
    </section>
  );
}
