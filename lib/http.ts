export type ApiResult<T> = {
  data?: T;
  error?: string;
};

export class UpstreamError extends Error {
  constructor(readonly status: number, readonly publicMessage?: string) {
    super(publicMessage ?? `Upstream request failed with ${status}`);
    this.name = 'UpstreamError';
  }
}

export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = typeof payload?.message === 'string' ? payload.message : typeof payload?.error === 'string' ? payload.error : undefined;
    throw new UpstreamError(response.status, message);
  }

  return payload as T;
}
