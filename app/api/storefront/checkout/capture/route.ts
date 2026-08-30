import { NextResponse } from 'next/server';
import { captureCheckout } from '@/lib/fleetbase/storefront';
import { runAfterOrderPlacedHooks, runBeforeCheckoutCaptureHooks } from '@/plugins/registry';
import { apiError, readJsonBody } from '@/lib/api';
import { checkoutCaptureInputSchema } from '@/lib/contracts';

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request, checkoutCaptureInputSchema);
    const payload = { token: body.token, notes: body.notes, transactionDetails: body.transactionDetails, idempotencyKey: body.idempotencyKey };
    const finalPayload = checkoutCaptureInputSchema.parse(await runBeforeCheckoutCaptureHooks(payload));
    const order = await captureCheckout(finalPayload);
    const hookErrors = await runAfterOrderPlacedHooks(order);
    const response = NextResponse.json({ order });
    response.cookies.delete('cart_id');
    if (hookErrors.length) {
      response.headers.set('X-Storefront-Hook-Warnings', String(hookErrors.length));
    }
    return response;
  } catch (error) {
    return apiError(error, 'Unable to capture checkout.');
  }
}
