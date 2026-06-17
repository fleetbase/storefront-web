import type { StorefrontPlugin } from './types';

function endpoint() {
  return process.env.STOREFRONT_ANALYTICS_WEBHOOK_URL;
}

export const analyticsPlugin: StorefrontPlugin = {
  id: 'analytics',
  name: 'Analytics Hooks',
  serverHooks: {
    async afterOrderPlaced(order) {
      const webhookUrl = endpoint();

      if (webhookUrl) {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'order.placed', order })
        });
        return;
      }

      console.info('[storefront-web] order placed', order);
    }
  }
};
