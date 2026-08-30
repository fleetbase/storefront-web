import config from '@/storefront.config';
import type { SlotName, StorefrontPlugin } from './types';

export function getPlugins(): StorefrontPlugin[] {
  const ids = new Set<string>();
  for (const plugin of config.plugins) {
    if (ids.has(plugin.id)) throw new Error(`Duplicate Storefront plugin id: ${plugin.id}`);
    ids.add(plugin.id);
  }
  return config.plugins;
}

export function getSlotComponents(slot: SlotName) {
  return getPlugins().flatMap((plugin) => plugin.slots?.[slot] ?? []);
}

export async function runBeforeCheckoutCaptureHooks(payload: unknown) {
  let finalPayload = payload;

  for (const plugin of getPlugins()) {
    if (plugin.serverHooks?.beforeCheckoutCapture) {
      finalPayload = await plugin.serverHooks.beforeCheckoutCapture(finalPayload);
    }
  }

  return finalPayload;
}

export async function runBeforeFleetbaseRequestHooks(request: Request) {
  let result = request;
  for (const plugin of getPlugins()) {
    if (plugin.serverHooks?.beforeFleetbaseRequest) result = await plugin.serverHooks.beforeFleetbaseRequest(result);
  }
  return result;
}

export async function runAfterFleetbaseResponseHooks(response: Response) {
  let result = response;
  for (const plugin of getPlugins()) {
    if (plugin.serverHooks?.afterFleetbaseResponse) result = await plugin.serverHooks.afterFleetbaseResponse(result);
  }
  return result;
}

export async function runAfterOrderPlacedHooks(order: unknown) {
  const errors: Array<{ pluginId: string; message: string }> = [];
  for (const plugin of getPlugins()) {
    if (!plugin.serverHooks?.afterOrderPlaced) {
      continue;
    }

    try {
      await Promise.race([
        plugin.serverHooks.afterOrderPlaced(order),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Hook timed out.')), 3_000))
      ]);
    } catch (error) {
      errors.push({ pluginId: plugin.id, message: error instanceof Error ? error.message : 'Hook failed.' });
      console.error(`[storefront-web] afterOrderPlaced hook failed: ${plugin.id}`);
    }
  }

  return errors;
}
