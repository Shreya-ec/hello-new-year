# HELLO 2027

**[Turn the page →](https://hellonewyear.pages.dev/)** · [Latest build](https://github.com/Shreya-ec/hello-new-year/actions/workflows/deploy.yml)

[![A gold paper corner peels back to reveal the new year against a midnight sky.](docs/cover.png)](https://hellonewyear.pages.dev/)

Pull the corner halfway and the page waits for you. Give it a flick, drag past 60% or press **Enter** on the fold to step into 2027.

## Five stops before midnight

- **[Reflect](https://hellonewyear.pages.dev/#stories)** · Open the blush album. Write down a moment you would live twice.
- **[Create](https://hellonewyear.pages.dev/#dream)** · Make a photo collage in [Vision Board Studio](https://hellonewyear.pages.dev/create/vision-board/) or [make a greeting](https://hellonewyear.pages.dev/create/greeting/). Choose **Parents & Elders** for English and Hindi blessings in lotus and marigold designs.
- **[Celebrate](https://hellonewyear.pages.dev/#traditions)** · Spin the globe. What do twelve grapes in Spain and an empty suitcase in Colombia have in common?
- **[Play](https://hellonewyear.pages.dev/#play)** · Spin the prize wheel, test the group’s memory or [invite friends to fill your Wish Jar](https://hellonewyear.pages.dev/play/wish-jar/).
- **[Midnight](https://hellonewyear.pages.dev/#celebrate)** · Find your city under the stars, make a wish and watch the clock strike twelve.

## What stays private

No account needed. Photos, drafts and [personal wishes](https://hellonewyear.pages.dev/saved/wishes/) stay in this browser. Download favourites before clearing site data.

**Wish Jar** replies live on the server until deleted. Send friends the invitation link and keep your recovery key private. With two or more replies, you can share the collection as a Story. Signatures are omitted, so check the messages themselves before posting.

The site counts completed page turns. Hearts and notes sent to the developer go to a separate private inbox.

## Run locally

Use Node.js 24 and npm 11.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The [local inbox](http://127.0.0.1:3001/) uses a separate SQLite database. For a production preview, run `npm run build && npm run preview` and open [localhost:3177](http://localhost:3177).

## Publishing

[GitHub Actions](.github/workflows/deploy.yml) checks every push. With production credentials configured, passing pushes to **`2027`** publish the site, Wish Jar, feedback endpoint and private inbox to Cloudflare Pages. Apply database migrations separately before releasing code that needs them.

[Deployment notes](docs/deployment.md) · [Tests](tests/) · [Design system](DESIGN-SYSTEM.md) · [Artwork](ARTWORK.md) · [Tradition sources](lib/traditions.ts)
