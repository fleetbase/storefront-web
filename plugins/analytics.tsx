import type { StorefrontPlugin } from './types';

function endpoint() {
  return process.env.STOREFRONT_ANALYTICS_WEBHOOK_URL;
}

function analyticsEvent(order: unknown) {
  const value = order && typeof order === 'object' ? order as Record<string, unknown> : {};
  return { event: 'order.placed', orderId: value.public_id ?? value.id, status: value.status };
}

export const analyticsPlugin: StorefrontPlugin = {
  id: 'analytics',
  name: 'Analytics Hooks',
  serverHooks: {
    async afterOrderPlaced(order) {
      const webhookUrl = endpoint();

      if (webhookUrl) {
        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(analyticsEvent(order)),
          signal: AbortSignal.timeout(3_000)
        });
        if (!response.ok) throw new Error(`Analytics webhook returned ${response.status}.`);
        return;
      }

      console.info('[storefront-web] order placed', analyticsEvent(order));
    }
  }
};
