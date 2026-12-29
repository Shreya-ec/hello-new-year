# HELLO 2027 · Manual deployment guide

**Production is the `2027` branch of [Shreya-ec/hello-new-year](https://github.com/Shreya-ec/hello-new-year/tree/2027), released manually to [hellonewyear.pages.dev](https://hellonewyear.pages.dev/).** The site and inbox run on Cloudflare even when the development computer is off.

[Release the site](#release-the-site) · [Check production](#check-production) · [Recover a release](#recover-a-release) · [Google Search](search.md) · [Database](#database-changes) · [Private inbox](#private-inbox) · [Next year](#next-year)

## What needs to ship?

| Change | Action |
| --- | --- |
| README, documentation or tests only | Commit and push to `2027`. No Cloudflare upload. |
| Pages, components, text, images, metadata or public Functions | Build and upload the **public site** once. |
| Developer inbox code or its sign-in verifier | Release the **inbox** separately. |
| Database schema | Review the SQL, test locally and apply the required migration before dependent code goes live. |
| Shared code used by both projects | Check compatibility and deploy both projects. Record both deployment IDs. |
| Ordinary new wishes, hearts or notes | No release. These are stored in D1. |

The [GitHub workflow](../.github/workflows/deploy.yml) checks pushes. Its publish step skips when the Cloudflare configuration is incomplete. **A green check alone does not establish what is live.** Keep automatic publishing unconfigured for manual releases. If the “Deploy the site, feedback receiver and private inbox” step actually ran, check the production commit before uploading again.

## Where everything lives

| Service | What to check |
| --- | --- |
| [Public Pages project](https://hellonewyear.pages.dev/) | `hellonewyear`, branch `2027`, [root configuration](../wrangler.jsonc), upload directory `.pages/`. |
| [Public Functions](../functions/api/) | Only `/api/feedback` and `/api/jar` go to Functions. Static assets and HTML are served by Pages. |
| Developer inbox | `hellonewyear-inbox`, branch `2027`, [inbox configuration](../inbox/wrangler.jsonc), upload directory `inbox/static/`. Its Function checks the production hostname. |
| Cloudflare D1 | Both projects bind `DB` to `hellonewyear-feedback`. The database persists across deployments. |
| Browser storage | Drafts, boards, saved work and personal wishes belong to the browser and origin where they were saved. A preview address has separate storage. |

The public project uses Next.js static export and [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/). Use Wrangler from the correct folder so it packages the matching Functions. Never upload the repository root, `.inbox/`, `.next/`, `.env*`, `.dev.vars*`, `.wrangler/` or a database backup.

## Start on a new Mac

Use Git, Node.js 24, npm 11 and Google Chrome for the browser checks. Wrangler is pinned through the project lockfile. The commands below use a macOS terminal in the repository root.

```sh
git clone --branch 2027 https://github.com/Shreya-ec/hello-new-year.git
cd hello-new-year
npm ci
npx wrangler login
npx wrangler whoami
npx wrangler pages project list
```

For an existing checkout, inspect `git status -sb` and `git remote -v` first. Preserve unfinished work. On a clean tree use `git switch 2027` and `git pull --ff-only origin 2027`. Confirm the GitHub identity has write access to **Shreya-ec/hello-new-year**. If you use GitHub CLI with multiple accounts, check `gh auth status` and switch with `gh auth switch --hostname github.com --user Shreya-ec` when needed. Restore your previous account after the push.

Wrangler should list both existing projects. If either is missing, check the signed-in account before proceeding. Do not create replacement projects or a second database during a routine release.

## Test locally

| Purpose | Command | Website | Private local inbox |
| --- | --- | --- | --- |
| Edit and refresh | `npm run dev` | [localhost:3000](http://localhost:3000/) | [127.0.0.1:3001](http://127.0.0.1:3001/) |
| Preview a finished build | `npm run build && npm run preview` | [localhost:3177](http://localhost:3177/) | [127.0.0.1:3178](http://127.0.0.1:3178/) |

For a phone, run the preview on a trusted network. Find the Mac's Wi-Fi address in System Settings or use `ipconfig getifaddr en0` if Wi-Fi is on en0. Open `http://<Mac-Wi-Fi-IP>:3177/` on the same network. Keep the Mac awake. The address can change. Local HTTP can limit clipboard and native sharing, so double-check those on the live HTTPS site. Use test messages only.

The preview uses its own SQLite files under `.inbox/`. The local viewer binds to loopback. To keep the whole preview on this Mac, use `npm run preview -- --hostname 127.0.0.1`. Stop a local server with Ctrl+C.

With the preview running, run the relevant tests in another terminal. These browser tests simulate dates without changing the system clock.

```sh
node tests/hero-counter.mjs
node tests/midnight-reveal.mjs
node tests/midnight.mjs
node tests/phone-menus.mjs
BASE=http://127.0.0.1:3177/ node tests/friends-jar.mjs
```

## Release the site

**1. Check the source.** Stop if any command fails. Use `npm ci` on a fresh checkout or after dependencies change.

```sh
git status -sb
git diff --check
npm run check
npm run lint
npm test
node tests/inbox.mjs
```

**2. Review and push.** Stage the intended files by name, including any new assets. Inspect the staged changes and confirm that no personal data or credentials are included.

```sh
git diff --cached --stat
git diff --cached --check
git diff --cached
git commit -m "Describe the change visitors will see"
git push origin HEAD:2027
git fetch origin 2027
git status -sb
git rev-parse HEAD origin/2027
```

The two hashes should match and the working tree should be clean. Check [the run for this commit](https://github.com/Shreya-ec/hello-new-year/actions/workflows/deploy.yml). If a push is rejected, reconcile changes before retrying. Avoid force pushes.

**3. Build the release.** A normal local build without the public origin sets `noindex`. Always use the production command below when publishing. It regenerates `out/`, copies it to `.pages/`, enables feedback and writes the Function routes. Keep any configured search verification values available at build time. See [Search Console](search.md).

```sh
npm run build:pages
NEXT_PUBLIC_SITE_URL=https://hellonewyear.pages.dev node tests/seo.mjs .pages
cat .pages/_routes.json
cat .pages/feedback.json
```

Expect the two API paths and `"enabled":true`. The SEO test checks route reachability, unique metadata, canonical URLs, the sitemap and social image. The current release has 18 public sitemap entries.

**4. Upload.** Record the previous production ID and commit before running the deploy command. If the source or build inputs changed, repeat the checks and build first.

```sh
npx wrangler pages deployment list --project-name hellonewyear --environment production
npx wrangler pages deploy .pages --project-name hellonewyear --branch 2027 --commit-hash "$(git rev-parse HEAD)"
```

## Check production

```sh
npx wrangler pages deployment list --project-name hellonewyear --environment production
curl -fsS https://hellonewyear.pages.dev/feedback.json
curl -fsS https://hellonewyear.pages.dev/robots.txt
curl -fsS https://hellonewyear.pages.dev/sitemap.xml
curl -fsS https://hellonewyear.pages.dev/ > /tmp/hello-2027-live.html
cmp .pages/index.html /tmp/hello-2027-live.html
```

- Check that the newest **Production** row matches the branch and short commit. Use the public hostname for final checks. The deployment-specific hostname has a different origin.
- Confirm the homepage matches the new build. A silent `cmp` means the bytes match. If different, allow propagation, then inspect the public markup and response headers.
- On a phone, reload the white cover, peel it, follow a menu link, open a tradition and try a card download. Check Midnight and the private Wish Jar entry point. Use local tests for data-writing flows.
- Record the date, commit, production deployment ID, previous ID, checks and any migrations in your release notes. Keep credentials and private messages out of the notes.

## Recover a release

Open **Cloudflare Dashboard → Workers & Pages → project → Deployments**. Select the last known good production deployment, open its menu and choose **Rollback to this deployment**. Verify the public address and the restored commit. Repeat for the other project only if it was affected. See [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

A Pages rollback changes deployed files and Functions. It leaves D1 data and Git history in place. Check schema compatibility before rolling back. Fix or revert the faulty commit on GitHub and test again before the next upload. If the previous release is unavailable in Cloudflare, rebuild a known good commit in a separate clean checkout with the correct production settings.

## Database changes

For ordinary content and front-end releases, leave production D1 alone. The existing database has five setup files in [migrations](../migrations/).

| File | Purpose |
| --- | --- |
| `0001_feedback.sql` | Page turns, hearts and developer notes |
| `0002_inbox_sessions.sql` | Sign-in sessions for the separate inbox |
| `0003_wish_jars.sql` | Friends’ jars, notes and owner sessions |
| `0004_insights.sql` | Aggregate totals per India calendar day |
| `0005_truth.sql` | Anonymous feedback and optional comments, separate from hearts and notes |

### Local rehearsal

Use a separate persistence directory for Wrangler. From the repository root, run the following after building `.pages/`.

```sh
npx wrangler d1 migrations apply hellonewyear-feedback --local --persist-to .wrangler/jar-test
npx wrangler pages dev .pages --persist-to .wrangler/jar-test --ip 127.0.0.1 --port 3192
```

Then, in another terminal, run `node tests/jar-key.mjs` and `node tests/friends-jar.mjs`. They use the local server on port 3192. Keep browser tests that create or delete data pointed at an isolated local database.

### Before a real schema change

1. Add a new numbered SQL file. Keep it compatible with both the current release and the planned release wherever possible.
2. Check which changes are pending and record a recovery bookmark privately.

   ```sh
   npx wrangler d1 migrations list hellonewyear-feedback --remote
   npx wrangler d1 time-travel info hellonewyear-feedback
   ```

3. Compare the pending list with the actual schema. SQL previously applied with `d1 execute --file` can exist without a migration history entry. Reconcile any mismatch before applying anything. A migration list can include several pending files.
4. Only after reviewing every pending change and testing recovery, use `npx wrangler d1 migrations apply hellonewyear-feedback --remote`. Verify the schema and then release compatible code. A routine Pages upload never applies SQL.

For data incidents, record the incident time in UTC. [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) has a seven-day window on Workers Free. A full restore can replace recent wishes, feedback and sessions across **both** projects. Preserve newer data and review the impact with the owner before any restore. Prefer a corrective migration when possible. [D1 commands](https://developers.cloudflare.com/d1/cli-commands/)

## Private inbox

The public feedback Function accepts submissions. The hosted inbox has its own sign-in and 12-hour sessions. It can be used from a phone while the Mac is off. Keep the actual sign-in key in a password manager. Do not put it in a URL, source code, screenshots or a GitHub issue.

| Need | Method |
| --- | --- |
| Read feedback generated by the local preview | Open the loopback inbox listed under [local testing](#test-locally). |
| Read production feedback from a signed-in Mac | Run `npm run inbox:pages` and open [127.0.0.1:3180](http://127.0.0.1:3180/). This reads **live D1**. |
| Read the default local Wrangler database | Use `npm run inbox:pages -- --local`. A custom Wrangler persistence path is separate. |

**Inbox release only.** Run from the repository root after the same source checks as the public release. The working directory determines which configuration and Functions Wrangler uses.

```sh
(
  cd inbox &&
  ../node_modules/.bin/wrangler pages deploy static --project-name hellonewyear-inbox --branch 2027 --commit-hash "$(git rev-parse HEAD)"
)
curl -fsS https://hellonewyear-inbox.pages.dev/ | grep -q 'Sign in' && echo 'Sign-in screen available'
```

Confirm the sign-in screen appears in a signed-out browser. A successful public site release does not prove the private viewer works.

### Rotate the inbox key only when required

Back up the old key securely and move any existing `.inbox/phone-key.txt` out of the way. The generator refuses to overwrite it. Use a trusted Mac, a private terminal and the correct signed-in Cloudflare account.

```sh
node scripts/inbox-key.mjs --generate
```

Save the new file contents in a password manager before continuing. Pipe the verifier directly to the **inbox** project.

```sh
(
  set -eo pipefail
  cd inbox
  node ../scripts/inbox-key.mjs --verifier | ../node_modules/.bin/wrangler pages secret put INBOX_KEY_HASH --project-name hellonewyear-inbox
)
```

Run the manual inbox release above to activate the verifier. Existing sessions become invalid. Test the new sign-in and keep the key file outside shared folders.

## Private insights

Sign in at the [developer inbox](https://hellonewyear-inbox.pages.dev/). Reports default to seven India calendar days. Open **Wrapped** to preview and download totals. No report is published automatically. Login, report and image preview all use the existing private session and no-store headers.

The production website sends small groups of predefined counts to the existing feedback receiver. The browser keeps the last active minute locally to estimate visits after 30 minutes away. Storage denial, Do Not Track, Global Privacy Control or the opt-out under **Privacy & saved work** disable new usage tracking. Source names use known referrer domains or known utm_source values such as instagram, linkedin and whatsapp. Unknown links are grouped. The receiver derives broad country and hour at visit start. Each batch updates one daily D1 row. Raw URLs, identifiers, names, visitor content and cross-visit histories are excluded from analytics. Voluntary hearts and messages keep their existing storage.

Counts are estimates. Deleting browser data can increase first-time counts. Backgrounding a tab counts as a last visible location. Active time pauses after a minute idle. A share is an attempt, and a download is a request. Existing jars and notes feed separate summaries, so deleting a wish updates these totals. Opening an old message updates the opened count for the date it was received. Traffic cannot be backfilled.

Run `node tests/inbox.mjs` and `node tests/insight-layout.mjs` before publishing. Keep test messages and simulated visits out of production. The original setup scripts and 0004 were applied directly, so the Wrangler migration ledger can show earlier filenames as pending. Compare the schema before applying changes. Deploy both Pages projects for a coordinated analytics change. Publishing the public project alone leaves the private dashboard unchanged.

### The Brutal Truth

The signed-in Cloudflare inbox has a [private report](https://hellonewyear-inbox.pages.dev/#truth) with the same date filters as the rest of the inbox. Its voluntary feedback uses `0005_truth.sql`. Each submission has a single-use receipt for retry safety, an India calendar day, a fixed reason and an optional comment. No browser ID or device data is attached. Comments are excluded from the downloadable Wrapped report. The original note viewer still lists hearts and regular notes separately.

A departure under five seconds can include a reload. Closing a mobile browser may skip a departure event. Section jumps count toward scroll depth. Rapid taps, file errors and unfinished activities are approximate signals, not votes. Use them alongside direct feedback. No session replay, raw tap coordinates, typed drafts or Wish Jar messages are collected by usage reporting.

Use `BASE=http://127.0.0.1:3177/ node tests/honest-feedback.mjs` only with a disposable local inbox. Add `WEBKIT=1` to include WebKit. Test both Pages projects before publishing. The database already contains the older tables even when their migration ledger entries are missing.

## Wish Jar and privacy

- Jar invitations use a URL fragment. Anyone with that link can see the display name and send a note. Opening the jar requires the owner's browser session or private recovery code. Do not post real invitation links or recovery files in reports.
- Owner sessions last 60 days. The private key file contains the current code in plain text. Replacing the code revokes other sessions. Deleting a jar removes its wishes and sessions.
- Each jar holds up to 100 notes. Sealed notes open at the stored time. Changing the countdown city does not change a jar’s opening time.
- Notes are access-controlled and readable by database administrators. The developer feedback viewer does not display jar messages. Ordinary page turns are counted separately. Clearing site data can affect counts based on browser identifiers.
- For optional [Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/), configure the public `JAR_SITE_KEY` and encrypted `JAR_SECRET` together on the public project. Leave both unset in ordinary local tests. One without the other can block submissions.

## Free plan and troubleshooting

No custom domain or paid plan is required for these existing Pages addresses. Static files and Function calls have different limits. The two public endpoints and the private inbox consume Workers resources. Check Workers usage and D1 reads, writes and storage before New Year’s Eve. Review [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) before changing plans. Avoid paid upgrades unless explicitly approved.

| Symptom | First checks |
| --- | --- |
| Green GitHub run, old site | Inspect the actual deploy step, the Cloudflare **Production** branch and commit. Upload manually if skipped. |
| Wrong GitHub account or push denied | Check `git remote -v` and `gh auth status`. Use the authorised account. Never paste an access token into a remote URL. |
| Wrangler cannot find a project | Check `npx wrangler whoami`, project name and current folder. Sign in again if needed. |
| Home works but jar or feedback fails | Check `.pages/_routes.json`, the [D1 binding](https://developers.cloudflare.com/pages/functions/bindings/), migrations, quotas and any Turnstile pair. Avoid logging request bodies. |
| Old phone preview | Rebuild and refresh. Check the Mac's current Wi-Fi address, port and local network access. |
| Saved work appears blank | Check the browser profile and exact hostname first. Avoid clearing storage. |
| Public page shows `noindex` | Rebuild with `npm run build:pages` and check the canonical URL on the live hostname. See [Search](search.md). |

## Next year

Start from the last known good release. Keep old branches for reference. Coordinate the branch name in GitHub, workflow filters, Cloudflare production settings and the manual commands before publishing. Review [the countdown target](../lib/time.ts), city tests, dated text, exports, annual counters, schema, SEO and social artwork together. Preserve saved projects and previously sealed jars. Keep the year-neutral favicon, public hostname and verification proof. Check old bookmarks, invitation links, redirects and the sitemap before switching traffic.
