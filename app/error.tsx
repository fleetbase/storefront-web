'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[storefront-web] page request failed', { digest: error.digest, name: error.name });
  }, [error]);

  return (
    <section className="container stack" style={{ padding: '48px 0' }}>
      <h1>Storefront temporarily unavailable</h1>
      <p className="muted">We could not load the latest store information. Your cart has not been changed.</p>
      <button className="button" type="button" onClick={reset}>Try again</button>
    </section>
  );
}
