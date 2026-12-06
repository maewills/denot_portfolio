# How the code is laid out

Notion is the source of every word and picture (see `CLAUDE.md`); the code
reads it, lays it over its own fallback words, and draws the pages.

## `src/lib`: layers, lowest first

Each package imports only from the ones above it in this table.
`src/lib/layers.test.ts` reads every import and fails if one points the
other way, so two packages can never come to depend on each other.

| Package | What it holds |
| --- | --- |
| `analytics`, `frames`, `hooks`, `html`, `http`, `links`, `log` | Stand on their own. `log` is the one way the site writes to the server log (`logFor`). `html` is the `Markup` type, the only markup written into a page unescaped (`<Markup>`, src/components/Markup.tsx). `http` is the guarded fetch (`outbound.ts`) and the rate limit the routes share. |
| `notion`, `motion`, `season` | `notion` is Notion as it is: the client, blocks and properties, and the database's rows read by their Kind (`rows.ts`), each Kind meaning what the database says it does (an unticked Art row takes its chapter off the Art page; a Page row's Slug names a page). It imports nothing of the site's: which pages there are, and how their words are laid out, are `pages`' and `site`'s to say. |
| `media` | Files and pictures kept in Notion, served from `/media`: addresses, sizes, resizing, video embeds. |
| `site` | The site's facts as the code has them: the person, the CV, the work (`projects.ts`, `portfolio.ts`), art, links, icons' names. |
| `copy` | Every word by slot (`site-copy.ts`), Notion's laid over the code's (`slots.ts`), the reader a component uses (`words.ts`, `reader.ts`), and the seed that adds a Site Copy row for each slot Notion has none for (`seed.ts`). |
| `pages` | A Page or Work row's body, read (`page-body.ts`, `work-body.ts`) and laid over its page's slots (`page-words.ts`, `work-words.ts`). |
| `content` | Everything Notion says, read once and cached (`store.ts`), its pictures, and revalidation. |
| `seo`, `field-notes`, `brand` | What is made from all of it: metadata, structured data, `llms.txt`; the notes' feed and cards; the brand's files. |

`src/lib/site-url.ts` (the site's own address) and `src/lib/gsap.ts` import
nothing from `src/lib` and may be read by any layer.

Nothing in `src/lib` imports a component, but for `brand/stamp.ts`, which
draws the bookplate into the brand's files at build time.

## `src/components`

Shared pieces of every page sit at the root (the nav, the footer, the page
frame, the cookie banner). Each part of the site has a folder: `home`,
`folio` and `case-study` (the work), `art`, `field-notes`, `links`,
`season`, `ornaments`.

## `src/app`

Routes only: each page reads its words from `src/lib/content/store.ts`,
resolves the slots it draws, and hands them to components.
