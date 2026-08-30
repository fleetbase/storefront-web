import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="container stack" style={{ padding: '48px 0' }}>
      <h1>Page not found</h1>
      <p className="muted">The requested storefront page is unavailable or no longer exists.</p>
      <Link className="button" href="/">Return to the storefront</Link>
    </section>
  );
}
