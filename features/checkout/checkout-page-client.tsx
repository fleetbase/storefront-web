'use client';

import Link from 'next/link';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useMemo, useState } from 'react';
import { Slot } from '@/components/plugin-slot';
import { formatMoney } from '@/lib/format';
import type { Cart, CustomerPlace, Order, PaymentGateway, PreparedCheckout, ServiceQuote, StoreLocation } from '@/lib/types';
import { StripePaymentForm } from './stripe-payment-form';

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;
const supportedGatewayCodes = new Set(['stripe', 'cash']);
const gatewayCode = (gateway: PaymentGateway) => gateway.code ?? gateway.id;

export function CheckoutPageClient() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [places, setPlaces] = useState<CustomerPlace[]>([]);
  const [gateway, setGateway] = useState('');
  const [pickup, setPickup] = useState(false);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState<ServiceQuote | null>(null);
  const [prepared, setPrepared] = useState<PreparedCheckout | null>(null);
  const [status, setStatus] = useState('Loading checkout...');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const total = useMemo(() => (cart?.subtotal ?? 0) + (pickup ? 0 : quote?.amount ?? 0), [cart, pickup, quote]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/storefront/cart'), fetch('/api/storefront/gateways'),
      fetch('/api/storefront/store-locations'), fetch('/api/storefront/customer/places')
    ]).then(async (responses) => {
      const [cartPayload, gatewaysPayload, locationsPayload, placesPayload] = await Promise.all(responses.map((response) => response.json()));
      if (!active) return;
      const availableGateways = ((gatewaysPayload.gateways ?? []) as PaymentGateway[]).filter((candidate) => supportedGatewayCodes.has(gatewayCode(candidate)));
      setCart(cartPayload.cart ?? null);
      setGateways(availableGateways);
      setLocations(locationsPayload.locations ?? []);
      setPlaces(placesPayload.places ?? []);
      setGateway(gatewayCode(availableGateways[0] ?? { id: '' }));
      setOrigin(locationsPayload.locations?.[0]?.place?.id ?? '');
      setDestination(placesPayload.places?.[0]?.id ?? '');
      setStatus(cartPayload.error ?? gatewaysPayload.error ?? locationsPayload.error ?? '');
    }).catch(() => active && setStatus('Unable to load checkout. Try again.'));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setQuote(null);
    setPrepared(null);
  }, [origin, destination, pickup, gateway]);

  async function fetchQuote() {
    if (!cart?.id || pickup || !origin || !destination) return;
    setQuoteLoading(true);
    setStatus('');
    try {
      const response = await fetch('/api/storefront/service-quote', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart: cart.id, origin, destination })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? 'Unable to calculate delivery.');
      setQuote(payload.quote ?? null);
    } catch (cause) {
      setQuote(null);
      setStatus(cause instanceof Error ? cause.message : 'Unable to calculate delivery.');
    } finally {
      setQuoteLoading(false);
    }
  }

  async function prepareOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatus('');
    try {
      if (!cart?.items?.length) throw new Error('Your cart is empty.');
      if (!gateway) throw new Error('No supported payment method is configured.');
      if (!pickup && !quote?.id) throw new Error('Calculate delivery before placing this order.');
      const response = await fetch('/api/storefront/checkout/prepare', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gateway, cart: cart.id, service_quote: pickup ? undefined : quote?.id, pickup, cash: gateway === 'cash' })
      });
      const checkout = await response.json() as PreparedCheckout & { error?: string };
      if (!response.ok) throw new Error(checkout.error ?? 'Unable to prepare checkout.');
      if (gateway === 'stripe') {
        if (!stripePromise || !checkout.clientSecret) throw new Error('Card payments are not configured correctly.');
        setPrepared(checkout);
      } else {
        const captureResponse = await fetch('/api/storefront/checkout/capture', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: checkout.token, notes, idempotencyKey: crypto.randomUUID() })
        });
        const captured = await captureResponse.json();
        if (!captureResponse.ok) throw new Error(captured.error ?? 'Unable to place order.');
        setOrder(captured.order);
      }
    } catch (cause) {
      setStatus(cause instanceof Error ? cause.message : 'Unable to place order.');
    } finally {
      setLoading(false);
    }
  }

  if (order) return (
    <section className="container" style={{ padding: '36px 0 56px' }}>
      <h1>Order placed</h1><p className="muted">Your order was created successfully.</p>
      <p><strong>Order:</strong> {order.public_id ?? order.id}</p>
      <Link className="button" href={`/orders/${order.id}`}>View order</Link>
    </section>
  );

  return (
    <section className="container two-column" style={{ padding: '32px 0 56px' }}>
      <div className="stack">
        <div><h1>Checkout</h1><p className="muted">Choose delivery or pickup and securely place your order.</p></div>
        {prepared?.clientSecret && stripePromise ? (
          <Elements stripe={stripePromise} options={{ clientSecret: prepared.clientSecret }}>
            <StripePaymentForm checkoutToken={prepared.token} notes={notes} onCaptured={setOrder} onCancel={() => setPrepared(null)} />
          </Elements>
        ) : (
          <form className="stack" onSubmit={prepareOrder}>
            {!cart?.items?.length && <p role="alert" style={{ color: 'var(--error)' }}>Your cart is empty. Add products before checkout.</p>}
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={pickup} onChange={(event) => setPickup(event.target.checked)} /> Pickup order
            </label>
            {!pickup && <>
              <label className="stack" style={{ gap: 8 }}><strong>Pickup location</strong>
                <select className="field" required value={origin} onChange={(event) => setOrigin(event.target.value)}>
                  <option value="">Select a store location</option>
                  {locations.map((location) => <option key={location.id} value={location.place?.id ?? ''}>{location.name}</option>)}
                </select>
              </label>
              <label className="stack" style={{ gap: 8 }}><strong>Delivery address</strong>
                <select className="field" required value={destination} onChange={(event) => setDestination(event.target.value)}>
                  <option value="">Select a saved address</option>
                  {places.map((place) => <option key={place.id} value={place.id}>{place.name ?? place.address ?? place.id}</option>)}
                </select>
              </label>
              {!places.length && <p className="muted">No saved delivery addresses are available. Add an address in your account before checkout.</p>}
              <button className="button secondary" type="button" disabled={!cart?.id || !origin || !destination || quoteLoading} onClick={fetchQuote}>
                {quoteLoading ? 'Calculating...' : quote ? 'Recalculate delivery' : 'Calculate delivery'}
              </button>
            </>}
            <label className="stack" style={{ gap: 8 }}><strong>Payment method</strong>
              <select className="field" required value={gateway} onChange={(event) => setGateway(event.target.value)}>
                <option value="">Select a payment method</option>
                {gateways.map((paymentGateway) => <option key={paymentGateway.id} value={gatewayCode(paymentGateway)}>{paymentGateway.name ?? gatewayCode(paymentGateway)}</option>)}
              </select>
            </label>
            <Slot name="Checkout.paymentMethods" props={{ gateway }} />
            <label className="stack" style={{ gap: 8 }}><strong>Order notes</strong>
              <textarea className="field" style={{ minHeight: 100, paddingTop: 10 }} maxLength={10_000} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </label>
            <button className="button" disabled={loading || !cart?.items?.length || !gateway || (!pickup && !quote?.id)}>
              {loading ? 'Preparing checkout...' : gateway === 'stripe' ? 'Continue to secure payment' : 'Place order'}
            </button>
            {status && <p role="status" className="muted">{status}</p>}
          </form>
        )}
      </div>
      <aside className="stack" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, height: 'max-content' }}>
        <strong>Order summary</strong>
        <p style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><strong>{formatMoney(cart?.subtotal, cart?.currency)}</strong></p>
        {!pickup && <p style={{ display: 'flex', justifyContent: 'space-between' }}><span>Delivery</span><strong>{quoteLoading ? 'Calculating...' : quote ? formatMoney(quote.amount, quote.currency ?? cart?.currency) : 'Quote required'}</strong></p>}
        <p style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 12 }}><span>Total</span><strong>{formatMoney(total, cart?.currency)}</strong></p>
      </aside>
    </section>
  );
}
