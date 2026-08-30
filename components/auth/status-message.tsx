import React from 'react';

export function StatusMessage({ message, tone = 'muted' }: { message?: string | null; tone?: 'muted' | 'error' | 'success' }) {
  if (!message) {
    return null;
  }

  const color = tone === 'error' ? 'var(--error)' : tone === 'success' ? 'var(--success)' : 'var(--muted)';

  return <p role="status" style={{ color, margin: 0 }}>{message}</p>;
}
