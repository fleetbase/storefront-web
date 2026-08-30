'use client';

import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useState } from 'react';
import type { Order } from '@/lib/types';

type StripePaymentFormProps = {
  checkoutToken: string;
  notes: string;
  onCaptured: (order: Order) => void;
  onCancel: () => void;
};

export function StripePaymentForm({ checkoutToken, notes, onCaptured, onCancel }: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const confirmation = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
        confirmParams: { return_url: `${window.location.origin}/checkout` }
      });
      if (confirmation.error) throw new Error(confirmation.error.message ?? 'Payment could not be confirmed.');
      if (confirmation.paymentIntent?.status !== 'succeeded' && confirmation.paymentIntent?.status !== 'processing') {
        throw new Error('Payment is not ready to capture.');
      }

      const response = await fetch('/api/storefront/checkout/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: checkoutToken, notes, idempotencyKey: crypto.randomUUID() })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? 'Unable to place order.');
      onCaptured(payload.order);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to complete payment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <PaymentElement options={{ layout: 'tabs' }} />
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="button" disabled={!stripe || !elements || submitting}>{submitting ? 'Processing payment...' : 'Pay and place order'}</button>
        <button className="button secondary" type="button" disabled={submitting} onClick={onCancel}>Back</button>
      </div>
      {error && <p role="alert" style={{ color: 'var(--error)' }}>{error}</p>}
    </form>
  );
}
