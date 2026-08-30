# Release Checklist (legacy pointer)

The authoritative release process is [releasing.md](./releasing.md). This file remains for older links.

Use this checklist for the first public `v0.1.0` release.

## Repository Setup

Set the GitHub repository description to:

```text
Self-hostable commerce storefront powered by Fleetbase Storefront API.
```

Recommended repository topics:

- `fleetbase`
- `storefront`
- `ecommerce`
- `commerce`
- `headless-commerce`
- `self-hosted`
- `nextjs`
- `agpl`

## Before Tagging

- GitHub CI passes on `main`.
- `pnpm verify` passes locally.
- Docker image builds from a clean checkout.
- Demo Storefront validation checklist in `docs/validation.md` is complete.
- README screenshots or demo GIF are updated if a public demo store is available.
- Changelog entry for `0.1.0` is finalized.

## Release

1. Merge a fully green `dev-v0.1.0` pull request into `main`.
2. Allow the Fleetbase reusable release workflow to create `v0.1.0`.
3. Confirm the tag workflow publishes the curated `RELEASE.md` body.
