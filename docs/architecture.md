# How the code is laid out

Notion is the source of every word and picture (see `CLAUDE.md`); the code
reads it, lays it over its own fallback words, and draws the pages.

## `src/lib`: layers, lowest first

Each package imports only from the ones above it in this table.
`src/lib/layers.test.ts` reads every import and fails if one points the
other way, so two packages can never come to depend on each other.
`field-notes` here is what the notes are made into that is not drawn: the
feed, their metadata, which show and in what order, code highlighting and
Notion's colours. What draws them is `src/components/field-notes`.

| Package | What it holds |
| --- | --- |
| `html` | The `Markup` type, the only markup written into a page unescaped (`<Markup>`, src/components/Markup.tsx). It imports nothing, so a script written before paint (the season's, the cookie banner's) can be made in any layer. |
| `analytics`, `bio-scene`, `browser`, `frames`, `http`, `log` | Stand on their own, but for `html`. `analytics` is consent, PostHog and Google Analytics behind it, and the cookie banner's script before paint (`boot.ts`). `bio-scene` is the link-in-bio page's landscape and its parallax sums. `log` is the one way the site writes to the server log (`logFor`). `http` is the guarded fetch (`outbound.ts`) and the rate limit the routes share. |
| `notion`, `motion`, `season` | `notion` is Notion as it is: the client, blocks and properties, and the database's rows read by their Kind (`rows.ts`), each Kind meaning what the database says it does (an unticked Art row takes its chapter off the Art page; a Page row's Slug names a page). It imports nothing of the site's: which pages there are, and how their words are laid out, are `pages`' and `site`'s to say. |
| `media` | Files and pictures kept in Notion, served from `/media`: addresses, sizes, resizing, video embeds. |
| `site` | The site's facts as the code has them: the person, the CV, the work (`projects.ts`, `portfolio.ts`) and its order (`book.ts`: the book and each chapter's case studies, set in Notion; `reading-order.ts`: the Work page from top to bottom, which "Next study" walks), art, links, icons' names. |
| `copy` | Every word by slot (`site-copy.ts`), Notion's laid over the code's (`slots.ts`), the reader a component uses (`words.ts`, `reader.ts`), and the seed that adds a Site Copy row for each slot Notion has none for (`seed.ts`). |
| `pages` | A Page or Work row's body, read (`page-body.ts`, `work-body.ts`) and laid over its page's slots (`page-words.ts`, `work-words.ts`). |
| `content` | Everything Notion says, read once and cached (`store.ts`), its pictures, and revalidation. |
| `seo`, `field-notes`, `brand`, `readme` | What is made from all of it: metadata, structured data, `llms.txt`; the notes' feed, selection and highlighting; the brand's files; the README's pictures of the site, which `npm run readme-images` takes. |

### The words' path: `site`, `copy`, `pages`, `content`

Four packages carry a word from the code and Notion to a page, each one
step on. Their names alone do not say which step, so, in order:

- `site`: the code's facts and fallback words, in data files (`person.ts`, `projects.ts`, `portfolio.ts`). Imports `notion`, `media`, the seasons and the standalone packages; no words by slot.
- `copy`: every word by its Site Copy slot, the code's with Notion's rows over them (`site-copy.ts`, `slots.ts`, `projects.ts`; the pages about Megan one family of slots a module, `profile.ts`, `cv.ts`, `portfolio.ts`, `art.ts`, `links.ts`, sharing `entry-words.ts`). Imports `site` and below.
- `pages`: the bodies of Notion's Page and Work rows, read and laid over their page's or work's slots. Not the routes: those are `src/app`. Imports `copy` and below.
- `content`: the one read of Notion (`store.ts`), with `pages` and `copy` applied, cached for every route. Imports `pages` and below.

`browser` only asks about the visitor's browser (the ask for less motion, a
phone's width), read now or kept up as a hook; what moves something, brings
it in or takes it away, or holds the page still under a sheet
(`page-hold.ts`), is `motion`'s, and may lean on `browser` to ask. A hook
that serves one component lives beside it (`components/season/use-leaf-arrival.ts`).

`season` keeps the season as the visitor has it at its root (`season.ts`,
`store.ts`, `storage.ts`, `boot.ts`); `season/scene` draws its scenes and
what falls, and `season/tokens` makes its colours.

`src/lib/site-url.ts` (the site's own address), `src/lib/gsap.ts`,
`src/lib/clamp.ts` (a number held between two bounds) and
`src/lib/safe-storage.ts` (the browser's storage, safe where it is blocked;
every use of storage but the season's boot script goes through it) and
`src/lib/text-key.ts` (words as the site compares them: one key for every name
and heading it matches by, in `notion` and `pages` alike) import nothing from `src/lib` and may
be read by any layer; `layers.test.ts` holds them to it,
and to being the only modules at the root.

Nothing in `src/lib` imports a component, but for `brand/stamp.ts`, which
draws the bookplate into the brand's files at build time.

## `src/components`

The page's chrome is in `chrome` (the nav and its links, the footer, the page
frame), and the cookie banner and its settings button in `consent`. Small
pieces any page may use sit at the root (`Reveal`, `Markup`, `JsonLd`,
`SocialIcon`, the Ko-fi popup, the legal page, the postscript that ends the
About and Work pages). Each part of the site has a
folder: `home`, `folio` and `case-study` (the work), `art`, `field-notes`,
`links`, `season`, `ornaments`. `work-parts` holds the pieces the book, the
studies and the Work page all draw (the screenshot frames, the paragraphs,
roman numbers), so `folio` and `case-study` lean on it and never on each
other.

Styles: a component with an intricate layout of its own, drawn the same
wherever it is (the book, a case study, the before-and-after slider, a
screenshot frame), keeps it in a `*.module.css` beside it. Everything else
uses plain class names: a page's own layout (`pg-*`) in
`src/app/site-pages.css`, and what the whole site or the seasons share in
`src/app/globals.css` and `src/app/seasons.css`.

A few marks are drawn one way everywhere, in `globals.css`; reach for them
rather than drawing another:

- **`.sprig-quote`**: a quote with a sprig in its margin, level with its first
  line and clear of its words and of whatever is above it (the About band,
  the About page, a case study's field notes, a quote in a Field Notes post).
  Size it with `--sprig`.
- **`.pencil-underline`**: words underlined in pencil, line by line and
  under their descenders. A link whose words may wrap on a phone carries them
  in one of these spans, so each line keeps its own stroke; a stroke drawn on
  the link's own box runs under its last line only, or through the words.
  The lines need a line-height of about 1.5 or more. `.pencil-arrow` puts the
  pencil arrow after the words, riding in the link's right padding so it
  never wraps onto a line alone. The home Intro's card strikes words through
  with the same pencil (`.intro-struck`) and underlines its turn
  (`src/components/home/pencil-edit.ts` finds which words).


Tailwind's utilities (`mt-4`, `space-y-6`, `md:pt-8`) sit in
`@layer utilities`, and any rule outside a layer beats every layered one,
whatever its specificity. So the plain class rules above win over a utility
on the same element: that is how they are meant to work. But a rule outside
a layer for every element or for a bare element type (`*`, `p`, `ul li`)
would undo the utilities everywhere. The site's margin and padding reset sat
there once, and every spacing utility measured 0px until it moved. A reset
belongs in `@layer base`, beside Tailwind's preflight.
`src/app/cascade.test.ts` holds the stylesheets to that, and
`e2e/spacing.spec.ts` asks the browser, on one page of each kind, whether
any spacing utility is beaten.

Every `:hover` rule sits under `@media (hover: hover)`, the query Tailwind's
`hover:` variant uses too. A phone's browser gives a link `:hover` when a
finger lands on it, scrolling or not, and keeps it after: an entry of the
Work page's contents touched on the way down stayed underlined in pencil as
if chosen. Keyboard focus keeps its own `:focus-visible` rule outside the
query, for every device, so a rule once written for both is two.
`src/app/hover.test.ts` holds every stylesheet to that, and
`e2e/reading.spec.ts` checks a finger leaves the contents unmarked while a
mouse still underlines them.

`field-notes/blocks` draws a note's Notion blocks (the view side of
`src/lib/notion/blocks.ts`: rich text, code, equations, video, the copy
button); the rest of `field-notes` is the notes' own cards, shelf, tag row,
sign-off and frame.

## `src/app`

Each page reads its words from `src/lib/content/store.ts` and resolves the
slots it draws. The home page hands them to one component
(`src/components/home/HomePage.tsx`), since what it draws moves in the
browser. The inner pages are drawn on the server only, and each is drawn
once, so each sets its own markup in its route and borrows components only
for the pieces more than one page draws: About, CV, Work, Art and Sponsor
inside `PageFrame`, Privacy and Terms inside `LegalPage`, the links page
over `BioScene`. Field Notes' pages are made of `field-notes` components.

## `public`

**No picture the code names is missing**: a test reads every path a
component or stylesheet names (`src="/slider/sign.webp"`, `url("/scenes/moon.webp")`)
and fails on one with no file in `public/` (`src/lib/public-assets.test.ts`).
Before deleting a file from `public/`, search for its name; if the test still
passes once it is gone, nothing drew it.

Components no page draws any more, and the commit to bring each back, are in
[retired.md](retired.md).
