# Releasing

Normal releases use the Fleetbase module convention:

1. Create `dev-vX.Y.Z` from current `main`.
2. Set `package.json` to `X.Y.Z`; update `CHANGELOG.md`; replace `RELEASE.md` so its first line is `# vX.Y.Z`.
3. Open the release pull request into `main`. Require lint, typecheck, unit tests, coverage-100, Codecov project/patch, Playwright, production build, Docker smoke, CodeQL, and dependency review.
4. Merge only after all checks pass. `.github/workflows/release.yml` calls `fleetbase/fleetbase/.github/workflows/release-tag.yml@main` with `version-files: package.json` and inherited `_GITHUB_AUTH_TOKEN` credentials.
5. The resulting `vX.Y.Z` tag triggers `create-release.yml`, which publishes a non-draft GitHub Release from `RELEASE.md`. Semantic prerelease tags are marked prerelease.

`workflow_dispatch` with an explicit version is recovery-only. It does not replace the normal release PR. Never create a second manual tag when the reusable workflow is pending or failed. No workflow publishes a container until registry ownership, credentials, immutable naming, SBOM, and provenance conventions are approved.
