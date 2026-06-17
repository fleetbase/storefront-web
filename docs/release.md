# Release Checklist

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

1. Tag `v0.1.0`.
2. Create a GitHub release using the changelog summary.
3. Attach deployment notes and demo-store validation notes.
4. Announce that Fleetbase Console remains the admin layer and Storefront Web is the customer-facing frontend.
