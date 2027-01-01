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

# Admin sync

The Admin page is browser-only.

It fetches articles from Contentful, creates `public/articles.json`, and pushes the file to GitHub using a fine-grained GitHub PAT.

No Cloudflare environment variables or Pages Functions are required for sync.

For each sync:

1. Open `/admin`.
2. Enter the Contentful Delivery API token.
3. Enter the GitHub fine-grained personal access token.
4. Confirm the owner, repository, and branch.
5. Click **Fetch & push to GitHub**.

Both tokens exist only in React page memory. They are cleared after refresh or sync and are not written to localStorage.

GitHub token permissions:

- Repository: `delightincode/blog`
- Permission: Contents Read and write
- Recommended: short expiration
