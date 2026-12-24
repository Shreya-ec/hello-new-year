# HELLO 2027

**[Turn the page →](https://hellonewyear.pages.dev/)** · [Latest build](https://github.com/Shreya-ec/hello-new-year/actions/workflows/deploy.yml)

What would you take into 2027, and what would you leave on the last page of 2026?

[![A gold paper corner peels back to reveal the new year against a midnight sky.](docs/cover.png)](https://hellonewyear.pages.dev/)

Pull the gold corner halfway and let go. The page waits for you. Pull past 60% or give it a quick flick, and the new year takes over. Prefer the keyboard? Focus the fold with **Tab** and press **Enter**.

## Five ways to spend the last night of the year

- **[Reflect](https://hellonewyear.pages.dev/#stories)** · Pick a photo. Write down the part the camera missed.
- **[Create](https://hellonewyear.pages.dev/#dream)** · Make a vision board or write a letter to next December’s version of you.
- **[Explore](https://hellonewyear.pages.dev/#traditions)** · Find out what twelve grapes in Madrid and an empty suitcase in Colombia have in common.
- **[Play](https://hellonewyear.pages.dev/#play)** · Tell a story without naming names. Can your friends guess who was there?
- **[Midnight](https://hellonewyear.pages.dev/#celebrate)** · Pick a city, tuck a wish into the jar and watch the clock strike twelve.

No account needed. Your photos, wishes and creations stay in this browser on this device. Download favourites before clearing site data. The site counts completed page turns. Hearts and notes you choose to send go to the developer’s private inbox.

## Run locally

Use Node.js 24 and npm 11.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The [local inbox](http://127.0.0.1:3001/) uses a separate SQLite database. For a production preview, run `npm run build && npm run preview` and open [localhost:3177](http://localhost:3177).

## How updates go live

Every branch push runs [GitHub Actions](.github/workflows/deploy.yml) to check types, lint, test the site and inbox, build the static pages and verify search metadata. With Cloudflare credentials configured, passing pushes to **`2027`**, the default production branch, publish the site, feedback endpoint and private inbox to Cloudflare Pages. Other branches run checks only.

The production environment supplies `CLOUDFLARE_ACCOUNT_ID` and the encrypted `CLOUDFLARE_API_TOKEN`. Both projects share the existing D1 database. Deployments leave stored feedback and the inbox sign-in key in place. Apply any future schema changes separately before releasing code that needs them.

[Design system](DESIGN-SYSTEM.md) · [Artwork credits](ARTWORK.md) · [Tradition sources](lib/traditions.ts) · [Tests](tests/) · [Deployment notes](docs/deployment.md)
