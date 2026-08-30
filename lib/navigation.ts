export function safeRedirectPath(value: string | null | undefined, fallback = '/account') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }
  return value;
}

export function navigateBrowser(path: string, location: Pick<Location, 'assign'> = window.location) {
  location.assign(path);
}
