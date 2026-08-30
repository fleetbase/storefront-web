import { afterEach, describe, expect, it, vi } from 'vitest';

type ImagePattern = { protocol: 'http' | 'https'; hostname: string };
const nextConfigPath: string = '../next.config.mjs';

async function loadImageHosts() {
  const configExports = await import(nextConfigPath) as { imageHosts: () => ImagePattern[] };
  return configExports.imageHosts;
}

describe('Next image host configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('allows Fleetbase assets, configured hosts, the API host, and local development images', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('FLEETBASE_HOST', 'https://fleetbase.test');
    vi.stubEnv('NEXT_PUBLIC_IMAGE_HOSTS', 'cdn.test, images.test, cdn.test, ');
    const imageHosts = await loadImageHosts();
    const config = (await import(nextConfigPath) as { default: { allowedDevOrigins: string[] } }).default;

    expect(config.allowedDevOrigins).toEqual(['127.0.0.1']);
    expect(imageHosts()).toEqual([
      { protocol: 'https', hostname: 'flb-assets.s3.ap-southeast-1.amazonaws.com' },
      { protocol: 'https', hostname: 'cdn.test' },
      { protocol: 'https', hostname: 'images.test' },
      { protocol: 'https', hostname: 'fleetbase.test' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' }
    ]);
  });

  it('falls back safely for an invalid API host and excludes local hosts in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('FLEETBASE_HOST', 'not a url');
    vi.stubEnv('NEXT_PUBLIC_IMAGE_HOSTS', '');
    const imageHosts = await loadImageHosts();

    expect(imageHosts()).toEqual([
      { protocol: 'https', hostname: 'flb-assets.s3.ap-southeast-1.amazonaws.com' },
      { protocol: 'https', hostname: 'api.fleetbase.io' }
    ]);
  });

  it('uses safe defaults when optional image and API host settings are absent', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    delete process.env.FLEETBASE_HOST;
    delete process.env.NEXT_PUBLIC_IMAGE_HOSTS;
    const imageHosts = await loadImageHosts();

    expect(imageHosts()).toEqual([
      { protocol: 'https', hostname: 'flb-assets.s3.ap-southeast-1.amazonaws.com' },
      { protocol: 'https', hostname: 'api.fleetbase.io' }
    ]);
  });
});
