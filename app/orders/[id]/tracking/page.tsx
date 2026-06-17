import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { getCustomerOrder } from '@/lib/fleetbase/storefront';

export default async function OrderTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authenticated = Boolean((await cookies()).get('customer_token')?.value);

  if (!authenticated) {
    return <SignInPrompt title="Sign in to track this order" next={`/orders/${id}/tracking`} />;
  }

  const order = await getCustomerOrder(id).catch(() => null);

  if (!order) {
    notFound();
  }

  return (
    <section className="container" style={{ padding: '32px 0 56px', maxWidth: 760 }}>
      <div className="stack">
        <div>
          <h1>Track order</h1>
          <p className="muted">Order {order.public_id ?? order.id}</p>
        </div>
        <article className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
          <strong>{order.status ?? 'Pending'}</strong>
          <p className="muted" style={{ margin: 0 }}>
            {order.tracking_number ? `Tracking number: ${order.tracking_number}` : 'Tracking will appear here when the order is dispatched.'}
          </p>
        </article>
        <Link className="button secondary" href={`/orders/${order.id}`}>Back to order</Link>
      </div>
    </section>
  );
}
