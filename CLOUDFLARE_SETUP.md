# Cloudflare Pages setup

## Build settings

- Framework preset: Vite
- Build command: `npm run build`
- Build output directory: `dist`

## Pages secrets

In Cloudflare Dashboard > Workers & Pages > your project > Settings > Environment variables, add these as secrets:

- `CONTENTFUL_SPACE`: Contentful Space ID
- `CONTENTFUL_ENVIRONMENT`: usually `master`
- `CONTENTFUL_DELIVERY_TOKEN`: read-only Contentful Delivery API token
- `GITHUB_TOKEN`: fine-grained PAT with Contents write permission for this repository
- `GITHUB_OWNER`: `delightincode`
- `GITHUB_REPO`: `blog`
- `GITHUB_BRANCH`: `main`

Configure the variables for both Preview and Production where needed.

## Cloudflare Access

Protect these paths:

- `/admin`
- `/api/sync`

Add an Access application with one policy for your email address. Use email OTP or an identity provider.

Cloudflare Access can protect `/admin` and `/api/sync` even though the browser application is static.

## Sync flow

1. Open `/admin`.
2. Cloudflare Access verifies the user.
3. The button sends `POST /api/sync`.
4. Pages Function reads Cloudflare secrets.
5. The function fetches Contentful and commits `public/articles.json` to GitHub.
6. GitHub triggers a Cloudflare Pages deployment.
