# Theme Guide

Themes are named token presets in `lib/theme/index.ts`. Storefront Web maps the selected preset to CSS custom properties on the root layout.

Select a theme:

```bash
NEXT_PUBLIC_DEFAULT_THEME=marketplace
```

## Tokens

| Token | CSS variable | Purpose |
| --- | --- | --- |
| `background` | `--background` | Page background. |
| `surface` | `--surface` | Quiet section and panel background. |
| `surfaceStrong` | `--surface-strong` | Stronger neutral surface. |
| `text` | `--text` | Main text color. |
| `muted` | `--muted` | Secondary text. |
| `border` | `--border` | Borders and dividers. |
| `primary` | `--primary` | Primary actions and accents. |
| `primaryContrast` | `--primary-contrast` | Text on primary color. |
| `accent` | `--accent` | Secondary accent. |
| `success` | `--success` | Success states. |
| `warning` | `--warning` | Warning states. |
| `error` | `--error` | Error states. |
| `radius` | `--radius` | Shared border radius. |

## Adding a Theme

1. Add a preset to `themes` in `lib/theme/index.ts`.
2. Use accessible contrast for `primary` and `primaryContrast`.
3. Test product cards, forms, checkout, account, and empty states.
4. Set `NEXT_PUBLIC_DEFAULT_THEME` to the new key.

## Current Presets

- `default`
- `marketplace`
- `restaurant`
