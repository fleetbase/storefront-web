FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
RUN corepack enable
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_DEFAULT_LOCALE=en
ARG NEXT_PUBLIC_DEFAULT_THEME=default
ARG NEXT_PUBLIC_IMAGE_HOSTS=api.fleetbase.io,flb-assets.s3.ap-southeast-1.amazonaws.com
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_PROMO_BANNER
ARG NEXT_PUBLIC_CHECKOUT_MESSAGE
ARG NEXT_PUBLIC_SOCKETCLUSTER_HOST
ARG NEXT_PUBLIC_SOCKETCLUSTER_PORT
ARG NEXT_PUBLIC_SOCKETCLUSTER_SECURE=true
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_DEFAULT_LOCALE=${NEXT_PUBLIC_DEFAULT_LOCALE} \
    NEXT_PUBLIC_DEFAULT_THEME=${NEXT_PUBLIC_DEFAULT_THEME} \
    NEXT_PUBLIC_IMAGE_HOSTS=${NEXT_PUBLIC_IMAGE_HOSTS} \
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY} \
    NEXT_PUBLIC_PROMO_BANNER=${NEXT_PUBLIC_PROMO_BANNER} \
    NEXT_PUBLIC_CHECKOUT_MESSAGE=${NEXT_PUBLIC_CHECKOUT_MESSAGE} \
    NEXT_PUBLIC_SOCKETCLUSTER_HOST=${NEXT_PUBLIC_SOCKETCLUSTER_HOST} \
    NEXT_PUBLIC_SOCKETCLUSTER_PORT=${NEXT_PUBLIC_SOCKETCLUSTER_PORT} \
    NEXT_PUBLIC_SOCKETCLUSTER_SECURE=${NEXT_PUBLIC_SOCKETCLUSTER_SECURE}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/pnpm /usr/local/bin/pnpx /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 storefront
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
USER storefront
EXPOSE 3000
CMD ["node", "server.js"]
