# Deployment Guide

Storefront Web is a standard Next.js app with standalone output enabled.

## Docker Compose

```bash
cp .env.example .env.local
docker compose --env-file .env.local -f docker-compose.example.yml up --build
```

Use `/api/health` for container health checks.

The image runs as the non-root `storefront` user. Production requires HTTPS, an HTTPS `NEXT_PUBLIC_SITE_URL`, a single-store `STOREFRONT_KEY`, and a shared rate-limit service when more than one replica is used. Do not bake `.env` files into the image.

`NEXT_PUBLIC_*` values are public build configuration in Next.js. The Dockerfile declares explicit build arguments for the site URL, locale, theme, image hosts, Stripe publishable key, public plugin messages, and SocketCluster client settings. Compose forwards them from `--env-file .env.local`. Rebuild the image whenever one changes. Never pass `STOREFRONT_KEY`, `RATE_LIMIT_REST_TOKEN`, or analytics credentials as build arguments; provide secrets only to the running container.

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
- Set HSTS at the TLS edge after HTTPS is verified.
- Trust forwarding headers only from the known proxy; authentication limits use the forwarded client IP.
- Preserve or create `X-Request-ID` for correlation.

## Stripe

Configure an enabled Stripe gateway in Fleetbase and set its matching publishable key as `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. The built-in CSP permits only Stripe.js, Stripe API connections, and Stripe frames. Validate with Stripe test mode before production. If the key or backend gateway is absent, Stripe is not a usable checkout method.

## Health failure

`/api/health` returns 503 and only the names of missing/invalid settings. It never returns secrets or configured values. A production orchestrator should keep an unhealthy replica out of service.
