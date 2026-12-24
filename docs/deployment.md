# Deployment notes

The two Cloudflare Pages projects use Direct Upload through [GitHub Actions](../.github/workflows/deploy.yml). The production environment allows the `2027` branch only. Keep `CLOUDFLARE_API_TOKEN` scoped to Cloudflare Pages Edit on the deployment account. Keep the inbox key out of GitHub, including Actions.

## Verify a release

```sh
npm ci
npm run check && npm run lint && npm test
node tests/inbox.mjs
npm run build:pages
NEXT_PUBLIC_SITE_URL=https://hellonewyear.pages.dev node tests/seo.mjs .pages
```

The SEO check uses Chrome. The inbox test uses a temporary database. Ordinary local builds without `NEXT_PUBLIC_SITE_URL` use `noindex`. The Pages build sets the public origin and enables feedback.

If a check fails, fix the branch and push again. If a deployment fails, check both projects in Cloudflare before rerunning the workflow on the latest commit. They deploy in sequence and one may have succeeded. Use the previous successful deployment in each Pages project for a rollback. Database migrations are separate.

## Feedback and the developer inbox

The public Function only accepts submissions at `/api/feedback`. Only explicit responses carry a random browser identifier. Clearing site data or changing browsers can affect the responding browser count. The hosted inbox runs on a separate origin and sessions expire after 12 hours.

For local development, use `npm run dev`. For the production preview the local inbox is at [port 3178](http://127.0.0.1:3178/). Keep the local viewer on loopback. To read the live D1 inbox from a signed-in development machine, run `npm run inbox:pages` and open [port 3180](http://127.0.0.1:3180/).

To test the public Function locally, run `npm run build:pages`, `npx wrangler d1 execute hellonewyear-feedback --local --file=migrations/0001_feedback.sql` and `npx wrangler pages dev .pages`. Use `npm run inbox:pages -- --local` to read emulator data.

## Rotate the inbox key

Keep the new key in a password manager. Move any existing `.inbox/phone-key.txt` to a secure location before generating a replacement. Sign in to the correct Cloudflare account with Wrangler, then run from the repository root in a shell supporting pipefail.

```sh
set -eo pipefail
node scripts/inbox-key.mjs --generate
cd inbox
node ../scripts/inbox-key.mjs --verifier | ../node_modules/.bin/wrangler pages secret put INBOX_KEY_HASH --project-name hellonewyear-inbox
```

Rerun the production workflow on the latest commit to activate the new verifier and invalidate old sessions. Never upload the project root, the local database or the key file.
