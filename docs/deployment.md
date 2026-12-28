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

## Friends’ Wish Jar

Apply [0003_wish_jars.sql](../migrations/0003_wish_jars.sql) to the site’s D1 binding before releasing the jar. The workflow does not apply migrations. The Pages build routes `/api/jar` to a separate function. No guest messages go into the feedback inbox.

Local previews use a separate SQLite file under `.inbox/`. Use test messages over HTTP on trusted Wi-Fi. Local jars and recovery codes stay in that environment. For a browser check against a separate preview on port 3192, run `node tests/friends-jar.mjs`.

An invitation fragment identifies a jar and lets anyone with the link see its display name and send wishes. Owner access uses a 60-day HttpOnly cookie or a private recovery code. Only hashes of these credentials are stored. Replacing a code signs out other sessions. Messages are access-controlled and readable by database administrators. Deleting a jar removes its notes and sessions.

The optional private key file is a plain-text backup of the existing recovery code. Keep it private. Import reads the file in the browser, then submits only the code when the owner chooses Open my jar. Existing codes work without conversion. Replacing a recovery code invalidates previous key files.

To test the Pages build before publishing, use an isolated local database. Start the preview from the project root and run the two browser tests in a second terminal.

```sh
npm run build:pages
npx wrangler d1 execute hellonewyear-feedback --local --persist-to .wrangler/jar-test --file=migrations/0003_wish_jars.sql
npx wrangler pages dev .pages --persist-to .wrangler/jar-test --ip 127.0.0.1 --port 3192
```

```sh
node tests/jar-key.mjs
node tests/friends-jar.mjs
```

Each jar holds 100 notes. Burst limits are best effort per running instance. To enable the optional [Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/) on the public forms, configure `JAR_SITE_KEY` and the encrypted `JAR_SECRET` together in the site’s Pages environment. The function [verifies tokens](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) and checks the hostname. Leave both unset for local testing.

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
