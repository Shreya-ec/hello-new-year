# HELLO 2027 design system

## Where to work

[Global CSS](app/globals.css) defines the tokens, control primitives and page containers. [Shared CSS](app/shared.css) styles the navigation, footer, links, dialog, notifications and common states. Use the feature CSS modules for a composition such as the Rewind book or the Fortune deck. The homepage paper fold has its own geometry and compact navigation. The header and footer use the folded H from the favicon. Primary and secondary buttons have fully rounded ends, and compact icon buttons stay circular.

## Modes

[Frame](components/Frame.tsx) sets `data-mode` on the shell. Day pages use warm paper with a restrained blush or lavender wash. The Play entrance, Fortune, Leave It in 2026 and Midnight use dark navigation and a matching footer. The Play quiz and Wish Jar return to lavender, and Party Games keeps its warm ticket colours. Explore moves between the night globe and daytime activities inside its own canvas. The homepage changes mode through its page turn.

For shared navigation, use `--chrome`, `--chrome-ink`, `--chrome-line` and `--accent`. Their values follow the current mode. Keep form surfaces and exported artwork independent of the shell palette.

| Token | Value or purpose |
| --- | --- |
| `--paper`, `--ivory` | #fcf9f2 page and #fffdf8 stationery |
| `--blush`, `--lavender` | #f6e4e5 and #eee7f6 washes |
| `--ink`, `--muted`, `--gold` | #251e38 body, #675a70 supporting text and #815818 day accents |
| `--navy`, `--plum`, `--champagne` | #17102c, #2e1b43 and #ffe0a0 night colours |
| `--grain`, `--shadow`, `--radius` | Fine paper texture, low shadow and 8px corners on controls and panels |
| `--serif`, `--script` | Cormorant Garamond headings and short Pinyon Script flourishes |
| `--sans`, `--number` | DM Sans interface text and Space Grotesk numerals |
| `--page-title`, `--label`, `--tracking` | Fluid page heading, compact label and 0.16em label spacing |
| `--space-1` through `--space-6` | 4, 8, 12, 16, 24 and 32px |
| `--reading`, `--wide`, `--frame` | 790px reading column, 1120px spread and 1440px navigation content limit |
| `--gutter`, `--page-top`, `--heading-gap` | 5% side space, 20–52px top inset and 24–42px heading separation |
| `--tap`, `--focus`, `--ease` | 44px control target, #77458f focus outline and 180ms feedback |

## Reusable components

- [Frame and Logo](components/Frame.tsx) own home navigation, the five destinations, sound, saved work and notifications. [Navigation data](lib/navigation.ts) maps URLs to logical parents. Reset belongs to Create. Keep the storage keys independent of the display names.
- [Sheet](components/UI.tsx) provides a page title and optional description. Use `wide` for side-by-side editors. The header and [ReturnPlace](components/ReturnPlace.tsx) handle returning to a previous visit, including scroll and selected items. Download links leave this bookmark alone. Within an activity, Back or Previous goes to the preceding step.
- [Field, Entry, Tabs and Loading](components/UI.tsx) cover labelled controls, optional entries, pressed choices and accessible progress messages. Keep empty screens actionable with one useful next step. Announce save success after storage confirms it.
- [Choices and Result](components/Choices.tsx) support visual answers and focus on revealed results. [Card](components/Card.tsx) provides the canvas, download, share and copy actions. [Export helpers](lib/export.ts) handle file sharing and PNG fallback.
- Use a link for a destination and a button for an action. Apply `.btn`, `.btn.alt`, `.under`, `.chip` or `.icon` according to emphasis. Pair icon buttons with an accessible name. Use `data-hint` for short hover and keyboard explanations. Lucide supplies the interface icons.
- Use `notice(message)` from [storage](lib/storage.ts) for transient feedback. Keep errors that require action visible in the relevant form or dialog. The saved-work dialog uses native focus containment, Escape, a visible close button and a separate confirmation before clearing data.

## Responsive review

The homepage follows Make a Wish with Reflect, Create, Explore, Play and Midnight. The five links use the existing section anchors in [navigation data](lib/navigation.ts) from every page. Keep the first sheet clear. When the cover turns, the wordmark and sound control appear. As the reader scrolls into the journey, the same header stays in view and highlights the current section. Use the direct activity links in each spread and preserve the standalone URLs for existing bookmarks.

The ordinary header switches to its compact menu at 960px. Preserve the cover’s separate interaction. For short laptop screens, reduce the space above the work before reducing control sizes. Check wide and narrow art crops, short landscape views, document overflow, visible focus and the active navigation item. Keep motion optional and use the global reduced-motion override.

Run the production build and serve it as described in [README](README.md). Browser scripts take a `BASE` URL ending in a slash and use an isolated Chrome profile.

| Check | Command |
| --- | --- |
| Types, lint and unit tests | `npm run check && npm run lint && npm test` |
| All route widths and automated accessibility | `node tests/routes.mjs` |
| Internal links, control bounds, focus, menu and saved work | `node tests/shared.mjs` |
| Logical parents, saved projects and history | `node tests/navigation.mjs` |
| Editors, games and exports | `node tests/flows.mjs` and `MOBILE=1 node tests/flows.mjs` |
| Cover, Rewind and Midnight | `node tests/turn.mjs`, `node tests/rewind.mjs` and `node tests/midnight.mjs` |
