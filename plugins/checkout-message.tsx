import React from 'react';
import type { StorefrontPlugin } from './types';

function CheckoutMessage() {
  const message = process.env.NEXT_PUBLIC_CHECKOUT_MESSAGE;

  if (!message) {
    return null;
  }

  return (
    <p className="muted" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 12, margin: 0 }}>
      {message}
    </p>
  );
}

export const checkoutMessagePlugin: StorefrontPlugin = {
  id: 'checkout-message',
  name: 'Checkout Message',
  slots: {
    'Checkout.paymentMethods': [CheckoutMessage]
  }
};
