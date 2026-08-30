/** @type {import('next').NextConfig} */
export function imageHosts() {
  const hosts = new Set([
    'flb-assets.s3.ap-southeast-1.amazonaws.com',
    ...(
    (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '')
      .split(',')
      .map((host) => host.trim())
      .filter(Boolean)
    )
  ]);

  try {
    hosts.add(new URL(process.env.FLEETBASE_HOST ?? 'https://api.fleetbase.io').hostname);
  } catch {
    hosts.add('api.fleetbase.io');
  }

  if (process.env.NODE_ENV !== 'production') {
    hosts.add('localhost');
    hosts.add('127.0.0.1');
  }

  return Array.from(hosts).map((hostname) => ({
    protocol: hostname === 'localhost' || hostname === '127.0.0.1' ? 'http' : 'https',
    hostname
  }));
}

const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  allowedDevOrigins: ['127.0.0.1'],
  images: {
    remotePatterns: imageHosts()
  }
};

export default nextConfig;
