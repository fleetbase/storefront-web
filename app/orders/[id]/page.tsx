import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { Slot } from '@/components/plugin-slot';
import { formatMoney } from '@/lib/format';
import { getCustomerOrder } from '@/lib/fleetbase/storefront';

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authenticated = Boolean((await cookies()).get('customer_token')?.value);

  if (!authenticated) {
    return <SignInPrompt title="Sign in to view this order" next={`/orders/${id}`} />;
  }

  const order = await getCustomerOrder(id).catch(() => null);

  if (!order) {
    notFound();
  }

  return (
    <section className="container two-column" style={{ padding: '32px 0 56px' }}>
      <div className="stack">
        <div>
          <h1>Order {order.public_id ?? order.id}</h1>
          <p className="muted">{order.created_at ? new Date(order.created_at).toLocaleString() : 'Order details'}</p>
        </div>
        <article className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
          <strong>Status</strong>
          <p className="muted" style={{ margin: 0 }}>{order.status ?? 'Pending'}</p>
          <Slot name="OrderDetail.afterStatus" props={{ order }} />
        </article>
        {order.items?.length ? (
          <div className="stack">
            <h2 style={{ margin: 0 }}>Items</h2>
            {order.items.map((item) => (
              <article key={item.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 14 }}>
                <strong>{item.quantity}x {item.name}</strong>
                <p className="muted">{formatMoney(item.subtotal, order.currency)}</p>
              </article>
            ))}
          </div>
        ) : null}
      </div>
      <aside className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, height: 'max-content' }}>
        <strong>Summary</strong>
        {order.subtotal !== undefined && <p style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><strong>{formatMoney(order.subtotal, order.currency)}</strong></p>}
        {order.total !== undefined && <p style={{ display: 'flex', justifyContent: 'space-between' }}><span>Total</span><strong>{formatMoney(order.total, order.currency)}</strong></p>}
        {order.tracking_number && <Link className="button" href={`/orders/${order.id}/tracking`}>Track order</Link>}
        <Link className="button secondary" href="/orders">Back to orders</Link>
      </aside>
    </section>
  );
}
