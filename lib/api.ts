import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import { UpstreamError } from '@/lib/http';

export const DEFAULT_MAX_JSON_BYTES = 16 * 1024;

export class RequestValidationError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = 'RequestValidationError';
  }
}

export async function readJsonBody<T>(request: Request, schema: ZodType<T>, maxBytes = DEFAULT_MAX_JSON_BYTES): Promise<T> {
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new RequestValidationError('Request body is too large.', 413);
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    throw new RequestValidationError('Request body is too large.', 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new RequestValidationError('Request body must be valid JSON.');
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new RequestValidationError(result.error.issues[0]?.message ?? 'Request body is invalid.');
  }

  return result.data;
}

export function apiError(error: unknown, fallback: string, fallbackStatus = 500) {
  if (error instanceof RequestValidationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (error instanceof UpstreamError) {
    const status = error.status >= 400 && error.status < 500 ? error.status : fallbackStatus;
    return NextResponse.json({ error: fallback }, { status });
  }

  return NextResponse.json({ error: fallback }, { status: fallbackStatus });
}

export function getRequestIp(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}
