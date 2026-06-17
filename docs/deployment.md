# Deployment Guide

Storefront Web is a standard Next.js app with standalone output enabled.

## Docker Compose

```bash
cp .env.example .env.local
docker compose -f docker-compose.example.yml up --build
```

Use `/api/health` for container health checks.

## Vercel

1. Import `fleetbase/storefront-web`.
2. Set required environment variables.
3. Set `NEXT_PUBLIC_SITE_URL` to the production domain.
4. Deploy.

## Fly.io

Use the Dockerfile as the deployment artifact. Set environment variables with `fly secrets set`.

## Render

Use a Docker web service and point Render at the repository Dockerfile.

## Reverse Proxy

When running behind Nginx, Caddy, Traefik, or another proxy:

- Terminate HTTPS at the proxy or platform.
- Forward `Host`, `X-Forwarded-Proto`, and `X-Forwarded-For`.
- Keep `NEXT_PUBLIC_SITE_URL` aligned with the public storefront URL.
- Restrict `NEXT_PUBLIC_IMAGE_HOSTS` to Fleetbase/CDN asset hosts used by the store.
