# HELLO 2027

A browser-local New Year experience built with Next.js App Router, TypeScript and React. It requires no account, API keys, external font requests or application server. Hosting access controls are separate from the application.

See the [shared design system](DESIGN-SYSTEM.md) for visual modes, tokens, component usage and responsive checks.

## Run

Use Node 24 and npm 11. In the folder containing this file, run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). To match the browser test defaults, run `npm run dev -- -H 127.0.0.1 -p 3177` instead.

## Build and serve

```sh
npm run build
python3 -m http.server 3178 --bind 127.0.0.1 --directory out
```

Open [the production export](http://127.0.0.1:3178/). Serve the entire out directory over HTTP(S) from the origin root, with directory indexes enabled. Each route has its own HTML file and a trailing slash. When deploying elsewhere, set NEXT_PUBLIC_SITE_URL to the new HTTPS origin before building so social preview images resolve correctly.

## Routes and features

The homepage moves through Discover → Reflect → Dream → Play → Celebrate. The five primary destinations are Explore, Reflect, Create, Play and Midnight. See `lib/navigation.ts` for menu order, feature labels, breadcrumbs and Saved work links. Existing routes and IndexedDB project keys are retained. Reset Lounge belongs to Create and still opens at `/reset/`.

Explore supports direct links to `/explore/#traditions`, `/explore/#ideas` and `/explore/#before`. Each Celebration Idea has its own fragment, such as `#ideas-friends`. Rewind 2026 uses one local draft in the existing IndexedDB project library. The original wrapped and journal records remain accessible under Earlier notes. Only matching recap entries seed the new draft. Private release text never enters the draft or exports.

| Path | Experience |
| --- | --- |
| / | Page turn, mood suggestions, traditions, reflection, creative tools, games and midnight |
| /explore | Ten illustrated New Year traditions, seven celebration plans and a saved checklist |
| /reflect | Rewind 2026, Memory Scrapbook, Gratitude and Leave It in 2026 |
| /reflect/2026-wrapped | Six optional chapters, visual prompts, a private release, photo selection, PNG sharing and journal PDF |
| /reflect/year-end | Opens the same book, showing earlier journal entries when available |
| /reflect/memory-museum | Memory Scrapbook with up to 12 dated and captioned photographs, reordering, PNG collage |
| /reflect/gratitude | Private dated entries |
| /reflect/leave-it | Six selectable reflections, custom items and downloadable 1080 × 1920 Story cards |
| /create | Vision Board Studio, Bucket List, Letter to Future Self, Greeting Studio, Digital Goodies and Reset Lounge |
| /create/vision-board | Six starter aesthetics plus four legacy templates, three layouts, upload, type, affirmations, stickers, colours, dragging, resizing, rotation and preview |
| /create/bucket-list | Photo categories, suggested wishes, reordering, editing, completion and PDF |
| /create/future-self | Dated letter, preview, PDF and optional local calendar event |
| /create/greeting | 30 editable wishes, five audiences, 12 distinct layouts with paired typography in the Theme & palette dropdown, editable messages, font overrides, PNG and sharing |
| /create/goodies | Six types of resource, two styles each |
| /reset | Six guided resets with optional steps, saved progress and PDF |
| /play | 2027 Era Quiz, Fortune, Party Games and Wish Jar |
| /play/2027-era | Five-question quiz with six results, suggested goals and share cards |
| /play/fortune | Random entertainment cards |
| /play/party-games | Most likely to, Guess the memory, New Year trivia, Would you rather and a 2026 memory quiz |
| /play/wish-jar | Local wishes, random draw and keepsake cards |
| /midnight | Device timezone or 13 city choices, live clock, motion control, celebration, wish entry and card |

Desktop opens with “20” on the white sheet and “27” on the sky behind the curl. Pull it back for “Goodbye 2026”. Phones and touch tablets start on that white cover with a small top-right curl. Tap the fold or drag down or left to reveal “Hello 2027”. Release before 60% to park the fold. At 60% the turn finishes automatically, even while the pointer is held down. Rotation preserves a partially turned page.

The desktop menu, opt-in sound control, New Year headline, countdown and actions appear when the turn finishes. Tap the return control or drag up to restore the cover. With the keyboard, use the arrow keys for 10% steps, Enter to turn and Home to restore the cover.

The mobile homepage keeps only sound after the turn. Inner pages retain their navigation. The footer and desktop homepage menu open a local project library and data controls. Wish picker selections last only while the page remains mounted. The homepage and Leave it in 2026 page let visitors check off thoughts or add their own. Only selected entries appear on the Story preview. Long lists split across cards, which can be saved or shared individually. The checklist stays in memory until reset or navigation. The illustrated cards link to their sources in lib/traditions.ts. Each card pairs a documented custom with a suggestion in bold. Visitors can download a 1080 × 1920 PNG or share the same file via their device’s share menu. If file sharing is unavailable, the image downloads instead. Cancelling the menu leaves the card unchanged. Earlier city bookmarks remain visible in Saved work.

## Implementation

- The app directory defines static routes and metadata. Feature modules in features hold interactive experiences. Shared navigation, clocks, progress controls, form fields and cards live in components. Styling combines Tailwind CSS with custom CSS and SVG. The short reveal uses CSS and respects reduced motion. Lucide provides interface icons.
- The four self-hosted typefaces are Cormorant Garamond, DM Sans, Space Grotesk and Pinyon Script, supplied through Fontsource. See ARTWORK.md for the visual assets and prompts.
- lib/time.ts uses the device clock and Intl timezone data. It finds the UTC instant of local January 1 midnight, counts through December 31 at 23:59:59 and then switches to the celebration. The quiz gives one point per choice. The most recent choice among tied leaders wins.
- lib/database.ts and lib/storage.ts use idb-keyval and Zod for an isolated IndexedDB store and schema validation. Personal data stays in this browser profile and origin. Changing devices, changing origins, storage eviction or clearing site data can remove access. Download finished creations. Save errors are surfaced in the UI. There is one current board. Replacing a saved board with a template or blank canvas prompts for confirmation. Switching between scrapbook and straight edges preserves photos, text and stickers. Eight edits can be undone during the session.
- Midnight stores unsent wish text and the card signature separately in the same local projects store. Switching panels, refreshing or reopening the same browser profile restores the saved drafts. Only the Add a wish action moves text to the jar. Clearing a field removes its draft, and Clear all work removes both. If the browser blocks storage, keep a copy before leaving.
- The board and card previews use their export canvas. Board presets are 2560 × 1440, 1440 × 3120, 1080 × 1920 and 1800 × 1800. Photos are decoded locally and resized to a maximum long edge of 1800 pixels. Use the piece menu and sliders as keyboard alternatives to dragging.
- lib/export.ts handles canvas images, downloads, native sharing and lazy-loaded jsPDF. The CopyText component handles clipboard access and manual selection. PDFs use rasterised pages to preserve fonts and multilingual glyphs available on the device. Their text is not selectable. Native sharing depends on HTTPS and browser support. Unsupported file sharing falls back to downloading a PNG. Calendar files contain a reminder only, with no letter text. No email is scheduled.
- Dependencies and locked versions are in package.json and package-lock.json. Development tools include TypeScript, ESLint with Next rules, PostCSS, Prettier, Playwright Core and Sharp. The accessibility scan uses axe-core from the locked lint dependencies.

## Verification

Run these commands in another terminal while the static server above is running. Browser tests use an isolated headless Google Chrome profile. They do not touch projects in your normal browser.

```sh
npm run check
npm run lint
npm test
export BASE=http://127.0.0.1:3178/
node tests/routes.mjs
node tests/navigation.mjs
node tests/rewind.mjs
node tests/studio.mjs
node tests/flows.mjs
node tests/journey.mjs
MOBILE=1 node tests/flows.mjs
node tests/resize.mjs
node tests/midnight.mjs
node tests/midnight-reveal.mjs
node tests/drafts.mjs
node tests/recovery.mjs
node tests/play.mjs
node tests/shared.mjs
node tests/explore.mjs
node tests/turn.mjs
node tests/traditions.mjs
node tests/greetings.mjs
node tests/palettes.mjs
node tests/leave-story.mjs
node tests/phone-fold.mjs
node tests/diagonal.mjs
```

For additional engine coverage, install the Firefox and WebKit builds matching Playwright Core with `node node_modules/playwright-core/cli.js install firefox webkit` and run `node tests/compatibility.mjs`. Set `ENGINES=chrome` to run the Chrome subset. Mobile viewports use emulated touch. These checks cannot certify physical devices or Safari.

The route suite checks direct loads, browser errors, HTTP errors and overflow at 23 viewport sizes from 280 to 1920 pixels wide. It scans each initial page with axe at laptop width. The navigation suite checks menu order, activity links, logical parents, browser history and existing project keys. The resize suite checks the cover, menu, paused turn and four board formats across portrait and landscape views. The flow suite exercises the forms, file generation, game logic, upload, local persistence and sharing fallback. The native share handoff is simulated to avoid sending content. The clock suite uses fixed instants, different cities, reduced motion, menu navigation, audio controls, saved wishes and clearing data. Live OS share sheets, calendar app imports and physical iOS and Android devices require device testing. Automated scans do not establish full accessibility conformance.
