# HELLO 2027 · Google Search

**Public URL** [hellonewyear.pages.dev](https://hellonewyear.pages.dev/) · [Sitemap](https://hellonewyear.pages.dev/sitemap.xml) · [Crawl instructions](https://hellonewyear.pages.dev/robots.txt) · [Search Console](https://search.google.com/search-console/)

## First-time setup

1. Use the personal Google account chosen by the project owner. In Search Console, check the account menu before adding a property. If the property already exists under that account, open it.
2. Choose **Add property → URL prefix** and enter `https://hellonewyear.pages.dev/` exactly. This covers the public site. The private inbox and temporary deployment addresses are separate hosts.
3. Choose **HTML tag**. Copy only the value of `content` from the tag Google supplies. The tag proves control of this site for that account. Use only a verification tag the owner requested.
4. Set `GOOGLE_SITE_VERIFICATION` in the ignored root `.env.local` on the machine that builds production. Preserve existing settings. Never paste a password, sign-in code or API token into this field. The verification value itself will be publicly visible in the HTML.
5. Build and publish using the [manual release guide](deployment.md#release-the-site). [The layout](../app/layout.tsx) includes the tag during the build. Setting a runtime variable on an already exported site will not change its HTML.
6. Check the live homepage source for the matching `google-site-verification` tag. Click **Verify** in Search Console. Keep the tag in future releases. A new build machine needs the same value. An alternative is Google's HTML verification file kept unchanged under `public/` and served at the root.
7. In **Sitemaps**, enter `sitemap.xml` after the prefilled site prefix. If Google asks for the whole address, use `https://hellonewyear.pages.dev/sitemap.xml`. Submit once. Return to the report to check **Success**, the last read date and discovered pages.
8. In **URL inspection**, inspect the homepage and priority URLs below. If a page is missing or significantly changed, run **Test live URL**. Resolve any access or canonical problems, then use **Request indexing** where appropriate.

Google's guides cover [ownership](https://support.google.com/webmasters/answer/9008080?hl=en), [sitemaps](https://support.google.com/webmasters/answer/7451001?hl=en) and [recrawl requests](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl). Discovery can take days or weeks. Google decides which pages to index and how to display them. Repeating a request does not speed it up.

## Priority pages

| Visitor intent | Public landing page |
| --- | --- |
| Find the whole experience | [HELLO 2027](https://hellonewyear.pages.dev/) |
| Collect friends’ wishes | [Wish Jar](https://hellonewyear.pages.dev/play/wish-jar/) |
| Send an English or Hindi New Year card | [Greeting Cards](https://hellonewyear.pages.dev/create/greeting/) |
| Count down by city and see fireworks | [Midnight](https://hellonewyear.pages.dev/midnight/) |
| Build a collage of goals | [Vision Board Studio](https://hellonewyear.pages.dev/create/vision-board/) |

Share clean public URLs. Keep jar invitation fragments, personal recovery files, saved work and the developer inbox out of search submissions.

## What to check after publishing

| Observation | Next check |
| --- | --- |
| Sitemap submitted but no results | Check **Pages** for indexing reasons and **URL inspection** for the last crawl and Google-selected canonical. A successful fetch only confirms that Google could read the sitemap. |
| Page shows as a duplicate | Compare the canonical URL with the intended public address, including HTTPS and the trailing slash. The older Gratitude and Year-end URLs intentionally point to Rewind. |
| Indexed, few impressions | In **Performance → Search results**, filter by page and review search queries, country, device and date range. Compare similar dates around New Year. |
| Impressions, few clicks | Compare what the query asks for with the page title, description and actual first screen. Rewrite the least clear promise, then compare click-through rates over time. |
| Blank Search appearance breakdown | Check overall Web impressions and the Pages and Queries tabs. The [Search appearance dimension](https://support.google.com/webmasters/answer/7576553?hl=en) groups specific result types. It is not an index coverage report. |
| No matches for a `site:` query | Use URL inspection to determine indexing status. [Google explains why the operator is incomplete](https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site). |

## Maintenance for developers

- [Page metadata](../lib/seo.tsx) produces the public canonical, social metadata, website identity, page details and breadcrumbs. Write a specific title and truthful description for each page. Google may select a different [title](https://developers.google.com/search/docs/appearance/title-link) or [snippet](https://developers.google.com/search/docs/appearance/snippet).
- [The sitemap](../app/sitemap.ts) uses [navigation data](../lib/navigation.ts). Add public features there and link them from a reachable page. Keep the two saved-work pages out of the sitemap. Protect private data with access checks even on pages marked `noindex`.
- Keep real explanatory text in the initial HTML. Exclude changing clock values and temporary status text from snippet selection with [data-nosnippet](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag). Avoid publishing user messages in HTML metadata.
- Build with `npm run build:pages` and run `NEXT_PUBLIC_SITE_URL=https://hellonewyear.pages.dev node tests/seo.mjs .pages`. The test also checks the Google tag if the same verification value is exported in the test shell. Check the live tag separately after deployment.
- If the hostname changes, update the production build origin, tests, links and social URLs. Verify the new property, retain the old property, set permanent redirects and submit the new sitemap. Review how visitors will recover jars and browser-only projects across origins before moving.
