# HELLO 2027

**What would you take into 2027, and what would you leave on the last page of 2026?**

![The gold corner of a white page peels back to reveal 27 against a midnight sky.](docs/cover.png)

Drag the gold corner and let go halfway. The page waits for you. Pull it to 60% and the new year takes over.

## Five ways to spend the last night of the year

- **Explore** · Find out what twelve grapes in Madrid and a suitcase in Colombia have to do with midnight.
- **Reflect** · Pick a photo from 2026. Write down the part of the story the camera missed.
- **Create** · Make a vision board or write a letter for next December’s version of you.
- **Play** · In *Guess the Memory*, tell a story without naming names. Can your friends guess who was there?
- **Midnight** · Pick a city, tuck a wish into the jar and watch the countdown reach zero.

No sign-up. Your saved work stays in this browser on this device. Download your favourites before clearing site data or switching devices.

## Run locally

Built with Next.js, React and TypeScript. Use Node.js 24 and npm 11.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). You can also focus the fold with **Tab** and turn the page with **Enter**.

**Check the code** · `npm run check && npm run lint && npm test`

## Search and launch

Without `NEXT_PUBLIC_SITE_URL`, builds use `noindex`. For launch, set it to the public HTTPS origin in your build environment. Optional `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` values are the HTML verification tokens.

Run `npm run build`, then `node tests/seo.mjs` with the same environment and Chrome installed. Serve `out/` at the site root with directory indexes enabled. Once visitors can open it without signing in, submit `/sitemap.xml` to Google Search Console and Bing Webmaster Tools.

[Design system](DESIGN-SYSTEM.md) · [Artwork](ARTWORK.md) · [Tradition sources](lib/traditions.ts) · [Browser tests](tests/)
