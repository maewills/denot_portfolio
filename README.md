# Denot · denot.app

Next.js 16 (App Router) site for Denot, deployed on Vercel.

## How this was made

Megan Aileen Williams designed and directed this site, and decides every
word on it. The code was written with
[Claude Code](https://claude.com/claude-code), Anthropic's AI coding agent,
and the history says so: most commits are Claude's, each linking the
session it came from, and Megan's are the merges of the pull requests
every change came in.

It began in August as a small Next.js site. On 30 November it moved onto
the Notion system of [REPO THEM](https://github.com/maewills/repo-them-cms),
her public template for sites written in Notion, and was built out from
there, most of it in the first two weeks of December.

What was hers:

- what the site is and who it is for, how it looks and moves, and what it
  says (the words live in Notion, where she edits them);
- the storybook artwork and the landscapes: her own designs, made in
  [Recraft](https://www.recraft.ai), an AI image tool, from vintage
  Halloween and storybook references, and kept only once each held to the
  look of those references and sat with the rest of the set;
- the standards every change is held to, written down with the reason for
  each in [`CLAUDE.md`](CLAUDE.md): Notion's words always win over the
  code's, and nothing is pushed until the checks pass;
- what went in: every change came as a pull request. She read Claude's
  account of it in the session, merged it once the checks passed, and
  checked it on the live site. Earlier changes she ran and tested on her
  own machine first.

What Claude did: wrote the code, its tests and its docs to those
standards, proposed how to build each piece, and ran the checks.

How the standard is held:

- every pull request runs types, lint, the unit tests and the end-to-end
  smoke set ([`.github/workflows/checks.yml`](.github/workflows/checks.yml)),
  and the whole end-to-end suite runs every night;
- a test is checked by breaking the code it covers and watching it fail;
- the docs in [`docs/`](docs) change with the code, and say why each rule
  exists as well as what it is;
- Dependabot proposes dependency updates every week, each at least two
  weeks old ([`.github/dependabot.yml`](.github/dependabot.yml)), and CI
  checks them like any other change;
- every page meets WCAG 2.2 AA, analytics start only after a visitor says
  yes, and a film loads its player only when play is pressed.

Why a portfolio carries this many tests: every word is edited live in
Notion, with no deploy, and the site turns through four seasons, each with
its own colours and motion, with every page checked in all four on a phone
and a laptop. The tests are what let it change that freely without
breaking.

Where to start:

- [`CLAUDE.md`](CLAUDE.md): the standing rules, each with its reason;
- [`docs/accessibility.md`](docs/accessibility.md): the standard, what
  checks it, and what a person still has to check;
- [maewills/denot_portfolio#116](https://github.com/maewills/denot_portfolio/pull/116):
  a security review's findings, fixed, each with a test shown to catch it;
- [`docs/seasons.md`](docs/seasons.md): how four seasons share one set of
  pages.

```bash
npm install
npm run dev          # http://localhost:3002
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests: analytics, Field Notes, site copy, Selected Work, the pages about Megan and the frames on Art (Playwright, builds the site)
npm run test:e2e:smoke  # the end-to-end smoke set a pull request runs (tests tagged @smoke)
npm run notion:fake  # a stand-in Notion with sample notes, for working on Field Notes
npm run notion:seed-copy -- --dry-run   # what the Notion database is missing of the site's words
npm run frames       # render the Art page's carved wooden frames (docs/frames.md)
npm run brand        # draw the logo files and the favicons from the bookplate stamp (docs/brand.md)
npm run pictures     # encode the landscapes, the moon, autumn's leaves and piles and the slider's sign to WebP (docs/performance.md)
npm run links:scene  # cut the landscape behind /links into parallax layers (docs/links.md; needs Python with Pillow, NumPy, SciPy)
npm run build
```

The TypeScript scripts (`frames`, `brand`, `pictures`, `season:*`, `notion:seed-copy`,
`notion:page-body`) all start from `scripts/cli.ts`, which names the script
to run; each script only exports its `main`, so a test can import it safely.

Where the code lives, and which way its packages may import one another:
**[docs/architecture.md](docs/architecture.md)**.

## Every word is edited in Notion

Every word on the site is a **Site Copy** row in the **🎃 Denot content**
Notion database. That includes page titles, share text and share pictures,
the privacy and terms pages. Change a row's **Text** and
the site follows within a minute, with no deploy.

An unticked row, or no row, shows the words in the code, so the site never
goes blank. **[docs/site-copy.md](docs/site-copy.md)** covers:

- finding a slot;
- what is safe to empty;
- the `{blanks}`;
- share pictures;
- seeding the database;
- adding a slot.

## The pages about Megan

The site says who made it: [About](https://denot.app/about),
[CV](https://denot.app/cv), [Work](https://denot.app/work),
[Art](https://denot.app/art), a link-in-bio page at
[/links](https://denot.app/links) and a way to back the work at
[/sponsor](https://denot.app/sponsor) (once `/support`, which still leads there): a coffee through Ko-fi
or GitHub Sponsors (each shown once its address is in the Link of its
`support.way.*` row, Ko-fi's button opening Ko-fi's own panel in a popup), GitHub Sponsors to back
REPO THEM (no button opens an email), and a way to get involved with The Dead Good Club (become a member, or donate) and Mobile Free
Mondays (take the pledge). They are written so that Google and AI
assistants can recognise **Megan Aileen Williams** as a founder, builder,
designer and artist.

Their words are Site Copy rows like every other (`profile.`, `cv.`,
`portfolio.`, `art.`, `links.`, `support.`), with the fallback in
`src/lib/site/`. Megan's portrait, job title and bio are her **Person** row
in Notion ([docs/field-notes.md](docs/field-notes.md#people)).

**No em dashes in the site's own words**: a test fails on one written in the
code or the docs (`src/lib/no-em-dash.test.ts`), and one typed into a Site
Copy row is taken out as it is read (`src/lib/notion/dashes.ts`). Titles use
a middle dot: "Field Notes · Denot". Writing is not site copy: a Field Note,
its title, captions and quotes, and an author's bio keep every dash as
written.

On [Art](https://denot.app/art) every picture hangs in a carved wooden frame
of its own: oak, walnut, mahogany, ebonised pear, chestnut, cherry, pine and
a walnut oval. Midori Note's film and each of Birdie Jung's tracks hang in
one too, played from YouTube or Bandcamp only when pressed. Pictures uploaded to a chapter's Art row in Notion hang in
place of the code's drawings (Image-making) or a chapter's drawn plate, cut
for a phone when they have a Mobile Image. They are drawn in code and rendered to pictures with
`npm run frames`; **[docs/frames.md](docs/frames.md)** covers changing one
and adding one.

The link-in-bio page stands in the home page's opening landscape, cut into
five layers that move in parallax with the mouse, an Android phone's tilt
and the scroll, with the season's pieces drifting through it. Its buttons
are slips of paper that deal in, lean towards the mouse, lift and catch the
light; the first is a bookplate tooled in gold. With reduced motion it is the
still painting. **[docs/links.md](docs/links.md)** covers what moves and how,
and cutting the layers again with `npm run links:scene`.

Denot's logo is the purple bookplate stamp, **From the library of · Denot ·
London**. It is also the favicon and the home-screen icon. The logo files
are in `public/brand` (served at `denot.app/brand/`): SVG and 4096-pixel
PNG, clean, inked and reversed, plus a profile picture. All of them are
drawn from the stamp on the site with `npm run brand`;
**[docs/brand.md](docs/brand.md)** covers what each file is for and how to
change the stamp.

**No picture the code names is missing**: a test reads every path a
component or stylesheet names (`src="/slider/sign.webp"`, `url("/scenes/moon.webp")`)
and fails on one with no file in `public/` (`src/lib/public-assets.test.ts`).
Before deleting a file from `public/`, search for its name; if the test still
passes once it is gone, nothing drew it.

**[docs/seo.md](docs/seo.md)** covers changing a fact, adding pictures, the
rules the site keeps (one public email address, no figures for client work)
and the steps only Megan can take.

## Field Notes (the blog, written in Notion)

[denot.app/field-notes](https://denot.app/field-notes) is written in Notion, using
[REPO THEM](https://github.com/maewills/repo-them-cms)'s Notion system. To add a note:

1. In the **🎃 Denot content** database, add a row with **Kind = Post**.
2. Write it.
3. Tick **Published**.

It is on the site within a minute, or within seconds with a webhook. A future
**Published Date** schedules it. The intro line under the heading is the
`field-notes.intro` Site Copy row. Pictures, code, maths, video, tables and
the rest are drawn in the site's own style.

The site needs two Vercel settings, `NOTION_TOKEN` and `NOTION_DATABASE_ID`.
Without them, Field Notes is simply empty and every word comes from the code.
**[docs/field-notes.md](docs/field-notes.md)** covers:

- setting it up;
- every property;
- alt text;
- webhooks;
- troubleshooting.

[`.env.example`](.env.example) lists every setting.

## Selected Work (the book on the homepage)

The `#work` section is a book that fills the section: each project is a spread
(one page on a phone) and moving between projects turns a page. Visitors can
click or tap a page, drag or swipe it, use the arrow keys, or the controls
underneath. A dragged page turns when it is let go past a third of the way,
or flicked; held still and then let go, it is not flicked, however fast it
was brought there (`releaseVelocity` in `src/components/folio/flip-math.ts`).
"Read the case study" opens `/work/<id>`: as a panel over the book
when clicked from the site, and as a full page when the address is opened
directly, so every study can be shared and found by search.

- **Words.** Every word is a Site Copy row in Notion: `book.` for the book,
  `book.project.<id>.` for each project, `study.` for a case study
  ([docs/site-copy.md](docs/site-copy.md)). A work's name, type, line, year,
  role, client, link and chapter are also on its own Work row (Title, Work
  Type, Description, Year, Role, Client, Link, Theme), which wins, and the
  row's page tells its story under headings (The problem, What I did, What
  came of it…), which wins over all of them
  ([A piece of work's own row](docs/site-copy.md#a-piece-of-works-own-row)).
- **Order, set in Notion.** Each piece of work has a row with **Kind** = Work
  and its id in **Slug**. Give a case study a number in **Order** to put it in
  the book, at that place; leave Order empty to leave it out. Either way it
  keeps its `/work/<id>` page and its plate on the Work page. Each Work-page
  chapter's case studies follow the same numbers, the unnumbered after, and
  "Next study" reads the Work page from top to bottom: chapter by chapter,
  each chapter's case studies and then its other work, so it follows a piece
  you move to another chapter with its Theme (`src/lib/site/reading-order.ts`).
  An unticked or **Hidden** row counts as no number, and a number on work
  outside the six Selected Work studies (Google Retail Training, The
  Sailor's Oracle) does nothing: the book holds only those six. That work
  has a case study all the same, shorter, at `/work/<slug>`, and so does new
  work: a ticked Work row with a new Slug is on the Work page with no code
  ([Adding work or a chapter from Notion](docs/site-copy.md#adding-work-or-a-chapter-from-notion))
  (`EntryStudyContent`), read in the Work page's order. With no numbers at
  all, the book holds every Selected Work study in the order of
  `src/lib/site/projects.ts`. Changes show within a minute, with no
  deploy (`src/lib/site/book.ts`).
- **Adding a project.** Add it to `src/lib/site/projects.ts` (the fields are
  described in `src/lib/site/project-types.ts`), then run `npm run notion:seed-copy`. The
  book, the case study, its `/work/<id>` page and the sitemap all follow.
- **Adding other work.** Add it to `ENTRIES` in `src/lib/site/portfolio.ts`,
  then run `npm run notion:seed-copy`. Its plate on the Work page, its case
  study at `/work/<slug>` and its line in llms.txt follow; so does the
  sitemap, unless it is client work (`clientWork: true`), which stays low
  key ([docs/seo.md](docs/seo.md), rule 2).
- **Screenshots.** Upload them to the work's row in Notion, **Desktop Image**
  and **Mobile Image**: within a minute they are in the book, the case study
  and on `/work`, in place of the files in `public/work/` named under `shots`.
  A frame with neither shows "Coming soon". The same goes for the Art page's
  chapters, on their Art rows
  ([docs/site-copy.md](docs/site-copy.md#pictures-of-the-work-and-the-art)).
- **Links out.** A project with a `site` gets a "Visit …" link under its
  screenshots in the book, and at the top and end of its case study. Its
  Work row's **Link** moves it.
- **Placeholder copy.** The top of `projects.ts` says which projects were
  written from their live sites and which still hold invented stand-ins.
- **Code.** `src/components/folio/` is the book (`flip-math.ts` holds the
  page-turn arithmetic, `use-flip.ts` the turn engine); `src/components/case-study/`
  is the study (`study.tsx` loads one for both its page and its panel,
  `parts.tsx` holds what the two kinds of study share); `src/app/@modal/` is
  what makes it open as a panel.

## Seasons

The site opens in autumn, exactly as it was drawn. A picker in the nav
lets a visitor switch to winter, spring or summer, and a **Festive**
switch adds decorations inside the landscapes (a pair of eyes in the trees, glowing jack-o'-lanterns and a bat in autumn;
Christmas lights blinking in a pattern; a tree in heavy blossom lit as for yozakura, with paper lanterns and glittering dew; fireflies). Outside autumn, a vintage bookmark unrolls
under the picker on a first visit and offers today's season, once: changing season answers it,
and a reload puts it away (unless the page went within 5 s of it coming out,
before it could be read: then it drops once more). Festive is not asked there;
it is the lightbulb in the home page's corner. A visitor who never changes
season stays in autumn for good. Once they change season (the bookmark's
switch or the picker), the seasons are on: every visit opens in the season
outside, turning with the calendar, and a season picked that is not the one
outside is a preview for that visit only (the tab closed, or 30 minutes
away from it, ends it). It is all kept in the visitor's browser
(`denot-season`, `denot-decorations`, `denot-season-asked` in
`localStorage`; `denot-season-preview`, `denot-season-preview-away` in
`sessionStorage`) and never sent anywhere
([docs/seasons.md](docs/seasons.md#previewing-and-following-the-seasons)).

- **Autumn never changes.** Every colour is a token whose autumn value is the
  literal it replaced; other seasons override tokens. Tests hold this.
- **Colours** per season are in `src/lib/season/tokens/palette.ts`. After changing
  one, or adding a colour token, run `npm run season:tokens`.
- **Your own artwork** (seasonal piles, character outfits, landscapes) drops
  in without code changes beyond listing the file.

[docs/seasons.md](docs/seasons.md) explains all of it.

## The nav

Four links at the centre of the page on a desktop; on a phone, a menu that
opens as one full-height sheet laid out as a book's contents page, set to
the left, with a floral sprig in each corner and the season picker under the
chapters, ruled off as they are. **[docs/nav.md](docs/nav.md)** covers both.

## Entrances

What script brings in (the home page's opening, the nav, the sections and
pages whose words rise into view) is unseen from the very first paint, so
nothing shows, goes and comes back: not on a first load, and not when the
home page starts again in a new season. With reduced motion, with scripting
off, or if script never arrives, the page is simply there.
**[docs/entrances.md](docs/entrances.md)** covers how it works and how to
add something that comes in by script.

## Accessibility

WCAG 2.2 AA on every page, in every season, on a phone and a laptop: a
skip link first on every page, one main landmark each, controls named by
the words on them, and inks deep enough for whatever is behind them.
`e2e/accessibility.spec.ts` runs axe-core's rules over all of it.
**[docs/accessibility.md](docs/accessibility.md)** covers what is checked,
what is let through on purpose, and what a person still has to check.

## Type

Three typefaces, all served from denot.app itself: **Fraunces** for display,
**Ysabeau Office** for body and UI, and **Reenie Beanie** for the few
pencilled words. They are declared in **`src/app/fonts.ts`** with
`next/font/google`, which fetches them from Google Fonts once, at build time,
and ships the files with the site (`/_next/static/media/`). No visitor's
browser asks Google for anything, so no visitor's IP address goes to Google,
and a slow connection to Google can no longer hold a page up.

- `fonts.ts` puts a CSS variable for each on `<html>`. The theme's tokens in
  `src/app/globals.css` (`--font-display`, `--font-sans`, `--font-hand`)
  name the variable first, then the family by name. Set type with the
  tokens, never a family name: a test fails on one.
- Fraunces keeps its optical size axis (`opsz`, which the title's flight
  sets), and both faces keep their italics. Its softness axis (`SOFT`) is
  left out: nothing sets it, and without it Fraunces' files weigh half as
  much for the same pixels (a test fails if something starts setting it). To
  add a weight, style or axis, change the call in `fonts.ts`; the next build
  fetches it.
- The build has to reach Google Fonts (Vercel's does). Visitors never do.

Tests: `src/app/fonts.test.ts` (what the build fetches),
`src/app/typography.test.ts` (the tokens and the rules that set type), and
"the fonts" in `e2e/site-pages.spec.ts` (no request to Google from `/`,
`/about` or `/field-notes`, and the axes still work).

## Analytics

Two tools, both **opt-in**: nothing loads, no cookies are set and nothing is sent until a visitor clicks **Accept All** in the cookie banner.

| Tool | Account / ID | What it gives you |
| --- | --- | --- |
| PostHog (EU Cloud) | `hello@denot.app` · project key `phc_yGAn…ot7ug` | Page views, autocaptured clicks, heatmaps, session replay (if enabled in the project), custom events |
| Google Analytics 4 | Measurement ID `G-YJCZX26GJ8` | Page views, scroll, outbound clicks, file downloads (enhanced measurement), custom events |

Everything lives in `src/lib/analytics/`:

- `config.ts`: the IDs, PostHog hosts and the list of production hostnames. The IDs are public by design, so they're in code, not in Vercel env vars, and every build gets them.
- `consent.ts`: stores the visitor's choice in `localStorage` (`analytics-consent`).
- `ga.ts`: loads gtag.js with Consent Mode v2. Analytics storage is granted on accept; ad storage, ad user data and ad personalisation are always denied.
- `google-guard.ts`: closes the page to Google's tag the moment consent is withdrawn. gtag.js keeps sending without asking the `dataLayer` (its reports on itself, `/a` and `/td`, about one load in two hundred, and a last one as the page goes), and `ga-disable` stops only GA4's own hits, so the guard drops every request for Google's tag hosts at the browser's ways of sending (`sendBeacon`, `fetch`, and an image, script or frame's `src`) until the visitor accepts again. The site's own requests and its films (YouTube) pass.
- `posthog-storage.ts`: `isPostHogStorageKey`, which recognises every cookie and storage key posthog-js writes, so withdrawal can remove them all.
- `index.ts`: `startAnalytics`, `stopAnalytics`, `setAnalyticsConsent`, `track(EVENTS.x, props)`, the click tracking for conversion links, and `syncConsentFromStorage` (cross-tab sync).
- `leaving.ts`: how a page went, as far as the page itself can tell: who took it away (the Navigation API's `navigate` event, with the calls that asked when it was code in the page) and what the visitor's own hands were doing (a reload key, the pointer gone up to the browser's buttons).
- `reloads.ts`: `watchReloads`, started by `AnalyticsProvider` on every page. A page that came by a reload says how the page before it went (`page_reloaded`); see [Why did a page reload?](#why-did-a-page-reload).

### How it behaves

- **Production only.** Data is sent only from `denot.app` / `www.denot.app`, so local dev and Vercel preview deployments never skew the numbers. If the site gets a new domain, add it to `TRACKED_HOSTNAMES`.
- **Ad-blocker resistant.** PostHog traffic goes through `/ingest/*` on our own domain (rewrites in `next.config.ts`, handled at Vercel's edge) instead of `*.posthog.com`. Only the paths posthog-js sends are passed on; PostHog's private API and other projects' scripts are the site's 404 ([docs/performance.md](docs/performance.md#the-analytics-proxy)).
- **Withdrawable.** "Cookie settings" (footer and privacy page) reopens the banner. Choosing **Essential Only** opts out of PostHog, stops its session replay, disables GA4, and deletes the `ph_<key>_posthog`, `_ga` and `_ga_*` cookies straight away. It also deletes everything PostHog keeps in localStorage and sessionStorage, including its own opt-out flag. Only the visitor's choice (`analytics-consent`, `cookie-consent`) stays. Nothing is set again on later visits. From that moment nothing more reaches Google from the page, not even what gtag.js had queued or its reports on itself (`google-guard.ts`). PostHog's last batch can still leave, through `/ingest`, with what it recorded while consent stood (the click on "Cookie settings" among it).
- **Every open tab.** A choice made in one tab applies to the site's other open tabs too (`storage` event in `AnalyticsProvider`), so a forgotten tab can't keep tracking or recreate the cookies.
- **PostHog starts opted out.** It's initialised with `opt_out_capturing_by_default` and `opt_out_persistence_by_default`, then opted in explicitly once the visitor has accepted. While it is opted out, PostHog's persistence is switched off: it deletes its cookie and storage, and every later write does nothing. **Keep both flags.** Without them, session replay keeps running after opt-out and rewrites the `ph_<key>_posthog` cookie (a fresh session id) on the next change to the page, right after it was deleted. Upgrading posthog-js doesn't change this; it behaves the same in current releases.
- **SPA page views.** PostHog records route changes itself (`defaults: "2026-01-30"`). GA4 relies on enhanced measurement's *page changes based on browser history events*, which is on for this property. Keep it on.

### Custom events (same name in both tools)

| Event | When | Properties |
| --- | --- | --- |
| `contact_clicked` | Any `mailto:` link | `method`, `location` (`hero` / `closing` / `footer` / page path), `label` |
| `portfolio_opened` | Any link to the Work page, `/work` (or `/portfolio`, which redirects there) | `location`, `label` |
| `case_study_opened` | A case study was shown, as a panel over the book or the Work page, or on its own page (`/work/<id>`) | `project`, `project_index`, `surface` (`panel` or `page`), `kind` (`study`: a Selected Work study; `entry`: the rest of the work) |
| `work_page_turned` | A page of the Selected Work book was turned | `project`, `project_index`, `method` (`click`, `drag`, `key`, `nav`, `catchword`) |
| `before_after_slider_dragged` | Before/after slider dragged | `input` (`mouse` / `touch`) |
| `season_changed` | A season picked in the nav or the opening bookmark | `season`, `from`, `source` (`picker` / `prompt`) |
| `decorations_toggled` | Festive turned on or off with the lightbulb in the corner | `on`, `season`, `source` (`picker`) |
| `season_prompt_shown` | The opening bookmark was shown | `outside` (today's season for the visitor) |
| `season_prompt_closed` | The opening bookmark was put away | `how` (answered: `switched`, a season chosen with its switch or the picker, or `escape`; or, when the visitor went on browsing, `clicked_away` / `scrolled` / `tabbed_away`, the action that rolled it up (the third, once it had been out 8 s), or `left_page`: another page, a reload or the tab closed), `out_ms` (how long it had been out) and `actions` (the visitor's scrolls, clicks elsewhere and Tabs out of it meanwhile). With `left_page`, how the page went, as far as it can tell (`src/lib/analytics/leaving.ts`): `left_by` (`script`: the page's own code, with `left_from`, where it asked; `link`; `history`: Back or Forward within the page; `browser`: its reload button or keys, a trackpad's pull, the tab closed; `unknown`: no Navigation API), `left_as` (`reload`, `push`, `replace`, `traverse`), `pulled_down` (a trackpad pull down at the top just before) and `drops_again` (true when `out_ms` was under 5 s, before it could be read: it drops again on the next load, once) |
| `page_reloaded` | A page loaded by a reload, saying how the page before it went (kept from one to the other in `sessionStorage`, `denot-left`) | `left_by`, `left_as`, `left_from`, `pulled_down` (as for `season_prompt_closed`), `reload_key` (F5, or R with Command or Control, in the 10 s before), `pointer` (`in` the page, gone from it through the `top` edge towards the browser's buttons, `out` another way, or `unseen`), `focused` (the page had the keyboard), `idle_ms` (since the visitor last pressed, clicked, typed or turned the wheel), `visible` (it was the tab in front), `lived_ms` (how long the page had been there). Read them with [Why did a page reload?](#why-did-a-page-reload) |
| `field_note_opened` | A Field Notes note was shown | `slug`, `tags` (comma-separated) |
| `social_clicked` | A link to one of Megan's profiles (any link with `data-social`), the footer's icons included, and the buttons of the Art page's chapters on her YouTube channel, her Bandcamp and her Etsy shop (a chapter added in Notion counts under its Link's host) | `network` (`github` / `linkedin` / `threads` / `bluesky` / `youtube` / `bandcamp` / `etsy`), `location` |
| `support_clicked` | A link with `data-support`: a tipping button on `/sponsor` (Ko-fi's opens Ko-fi's panel in a popup), "Sponsor REPO THEM" there and "Sponsor this project" on REPO THEM's case study (GitHub Sponsors), a "get involved" button (on `/sponsor` or a case study), the line under a Field Note | `method` (`kofi` / `githubsponsors` / `involved` / `page`; `kofi-panel` until December 2026, the Ko-fi panel's own button, now gone), `project` (for GitHub Sponsors from a project, getting involved), `location` |
| `link_in_bio_clicked` | A button on `/links` | `label`, `position` (1 is the top button) |

To tag a new section for `location`, add `data-track-location="name"` to a wrapper element. To add an event, add it to `EVENTS` in `src/lib/analytics/index.ts` and call `track(EVENTS.yourEvent, {...})`. Event and property names must be snake_case and at most 40 characters (GA4's limit).

### One-time dashboard setup

- **GA4 → Admin → Events:** mark `contact_clicked` (and optionally `portfolio_opened`) as **key events** so they show up as conversions.
- **GA4 → Admin → Data streams → Web:** keep enhanced measurement on, including *page changes based on browser history events*.
- **PostHog → Project settings:** turn on *Filter out internal and test users*. Events from `localhost` are marked `$internal_or_test_user`.

### Checking it works

1. Open `https://denot.app/?analytics_debug` and click **Accept All**.
2. PostHog logs every event to the browser console. They also appear under **Activity → Live events** at eu.posthog.com.
3. GA4 events appear in **Admin → DebugView**, and in **Reports → Realtime** within about a minute.

### Why did a page reload?

A page is never told who reloads it. So every page keeps watch while it is there (`leaving.ts`), and as it goes leaves what it saw for the page that loads next (`reloads.ts`: in `sessionStorage`, which a reload keeps; only with analytics accepted; taken out again by the very next page). A page that came by a reload sends it as `page_reloaded`. In PostHog: **Activity → Live events**, or filter events by `page_reloaded`.

| `left_by` | With | Who reloaded the page |
| --- | --- | --- |
| `script` | `left_from` naming the site's own code, e.g. `Object.startAgain` | The site: a change of season on the home page starts the page again (`src/lib/season/store.ts`). The only reload the site itself asks for |
| `script` | `left_from` with another origin: `chrome-extension://<id>/file.js`, a host, or `<anonymous>` (code with no file) | A script put into the page: a browser extension's (look its id up at `chrome://extensions`), a third-party tool's, or one typed in the console |
| `script` | no `left_from` | Asked for from where the page cannot see: a browser extension's own content script, or a `<meta http-equiv="refresh">` |
| `browser` | `reload_key` true | The visitor, from the keyboard |
| `browser` | `pointer` `top` | The visitor, most likely: the pointer had gone up to the browser's own buttons |
| `browser` | `pointer` `in`, `focused` true, `reload_key` false | Not the page, and not a reload key or the browser's buttons: the pointer was on the page and the page had the keyboard. An extension reloading the tab from its background (`chrome.tabs.reload`), the developer tools, the browser itself, or a way of asking the page never sees (its own right-click menu's Reload, a Touch Bar) |
| `browser` | anything else | The hands cannot tell. The pointer can reach the reload button without crossing the page's top edge: from another window, or before it ever came over a page just loaded (`out`, `unseen`). And a reload key pressed while the address bar has the keyboard never reaches the page (`focused` false). Read `idle_ms` and `lived_ms` with it |
| `unknown` | | A browser without the Navigation API (older Safari and Firefox): only the hands can be read |

The `script` rows, the reload key, the `top` pointer and an extension's background were each checked in a real Chrome with a real extension, real key presses and a real click on the reload button. `e2e/reload-causes.spec.ts` keeps the extension's three ways checked (it loads one into Chromium), and `e2e/analytics.spec.ts` the page's own side. To rule extensions in or out by hand, load the page in a private window: they do not run there unless allowed to.

### Tests

- `npm test` runs the unit tests:
  - `src/lib/analytics/analytics.test.ts` (posthog-js mocked): consent storage, hostname gating, PostHog/GA4 initialisation, Consent Mode signals, opt-out and storage cleanup, cross-tab sync, event sanitising and link tracking, and that withdrawing closes the page to Google before gtag.js hears of it.
  - `src/lib/analytics/google-guard.test.ts`: which addresses are Google's tag (and which are not: the site, its films, Google Fonts, look-alike hosts), and that each way of sending drops them while closed and lets everything else through.
  - `src/lib/analytics/posthog-consent.test.ts` (the **real** posthog-js in jsdom, network stubbed): Accept → Essential Only → Accept again. It checks what PostHog itself leaves in cookies, localStorage and sessionStorage, including after it tries to write again (session-id updates the way replay makes them).
  - `src/lib/analytics/leaving.test.ts` and `reloads.test.ts`: how a page went (who took it, where its code asked, the visitor's hands), and what a reloaded page says of the page before it: once, only after a reload of the same page moments ago, only with analytics accepted.
- `npm run test:e2e` builds the site with `NEXT_PUBLIC_ANALYTICS_FORCE=true` (so tracking runs on localhost), serves it on port 3100 and checks real browser behaviour:
  - nothing is sent before a choice is made;
  - Accept All goes through the `/ingest` proxy and reaches GA4;
  - consent is remembered on the next visit;
  - clicks are tracked;
  - Essential Only sends nothing;
  - withdrawing consent removes the cookies and PostHog's storage, and they stay gone (also after a reload);
  - withdrawing in one tab stops analytics in the site's other open tabs;
  - once consent is withdrawn nothing more reaches Google from that page, gtag.js's reports on itself included (`?gtm_latency=1` has it send them on every load, not one in two hundred);
  - accepting again works;
  - what a page sends as it goes (a reload, a link out) reaches neither PostHog nor GA4;
  - a page that was reloaded says how it came about (`page_reloaded`): the browser's reload, the page's own code with where it asked, a reload key; nothing after a link or Back, and nothing kept or said without analytics accepted;
  - a real browser extension reloading the page reads three ways, by how it did it: from its own script, from its background, from a script it put into the page (`e2e/reload-causes.spec.ts`, which needs the full Chromium that `npx playwright install chromium` brings).

  By default, outgoing analytics data is intercepted and never delivered. In the browser, Playwright's `page.route` answers it. But Chromium sends what a page sends as it goes (sendBeacon and keepalive requests: `$pageleave`, session replay, the bookmark's `left_page`) past `page.route`. So the test build's `/ingest` goes to a stand-in PostHog (`e2e/support/fake-posthog.mts`, set by `POSTHOG_INGEST_STAND_IN`). The tests read back from the stand-in what pages said as they went, and a page that is going sends GA4 nothing (`e2e/support/analytics.ts`). A request still unanswered as its page goes is sent again by PostHog, so one event can be heard by both: `everySent()` keeps one per `uuid`, as PostHog does. A test that is not about the cookie banner or the season bookmark starts as a `returning()` visitor (`e2e/support/visitor.ts`), who has answered both: the banner comes a second after a page loads, so a test that looks for it once can miss it and have it come up over its next click, and answering it on the page brings the bookmark down a moment later. Run `E2E_LIVE=1 npm run test:e2e` to send it all to the real PostHog and GA4 and check that both accept it. The first time on a new machine, run `npx playwright install chromium`.

- CI (`.github/workflows/checks.yml`) runs the types, lint and unit tests on every pull request and every push to main (a branch is checked through its pull request, so each check shows once). A pull request also runs the end-to-end smoke set: the tests tagged `@smoke` (every page, consent and analytics, what Notion sets, the book), about three minutes, as long as the unit tests, so a pull request is checked in minutes. The whole suite, some fifteen minutes, runs every night on main and by hand (Actions, Checks, Run workflow, on any branch; its result shows on that branch's pull request). A draft pull request runs the unit tests alone, and one that changes only docs (`*.md`, `docs/`) runs nothing. The suite needs no secrets: it builds against the stand-in Notion and PostHog. When it fails, what failed is kept as the run's `e2e-results` artifact for a week.

## Retired components

Sections no page drew any more were taken out of `src/components/`. Git
keeps every line; to bring one back, check it out from the commit before it
went:

| Component | Bring it back with |
|---|---|
| Philosophy, WhoWeWorkWith, MagicalModal, CurvedFlow, GrandFinale, MeanderingTimeline, WebGLShowcase, ConceptSection, HorizontalScroll, Skills, Closing | `git checkout d7cb801 -- src/components/<Name>.tsx` |
| WhatWeDo, and its skeleton hand | `git checkout b0fb035 -- src/components/WhatWeDo.tsx public/pointer.png` |
| LiveBook, Projects | `git checkout d0fb7aa -- src/components/<Name>.tsx` |
| Contact | `git checkout c8a0965 -- src/components/Contact.tsx` |
| The inline-SVG Bat, Cat, Ghost, Moon and Pumpkin | `git checkout 552eec6 -- src/components/illustrations` |

Most of the eleven drew a `.vintage-card` border, and WhatWeDo animated its
letters with `.char`; both rules went with them, and are still in
`src/app/globals.css` at those commits. A component comes back on the site
only once a page imports it, and its words must then move into Site Copy
slots: `src/lib/copy/every-word.test.ts` checks every file a page loads.
