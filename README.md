# Denot · denot.app

[![The home page of denot.app in autumn: "Denot" and "AppCraft for the strange." in a tall serif over a coloured-pencil autumn wood, maple leaves falling and a purple bookplate stamp to the right](docs/images/home.webp)](https://denot.app)

Next.js 16 (App Router) site for Denot, deployed on Vercel. Live at
[denot.app](https://denot.app).

## How this was made

Megan Aileen Williams designed and directed this site, and decides every
word on it. The code was written with
[Claude Code](https://claude.com/claude-code), Anthropic's AI coding agent,
to the standards she set.

It started in August as a small Next.js site, and on 30 November moved onto
[REPO THEM](https://github.com/maewills/repo-them-cms), her own public
template for sites written in Notion.

Hers:

- what the site is and who it is for, how it looks and moves, and what it
  says (the words live in Notion, where she edits them);
- the storybook artwork and the landscapes: her designs, made in
  [Recraft](https://www.recraft.ai) from vintage Halloween and storybook
  references, and curated into one set;
- the rules every change is held to, each written down with its reason in
  [`CLAUDE.md`](CLAUDE.md);
- what ships: every change comes in as a pull request, checked by CI, and
  goes live when she merges it.

Claude's: the code, its tests and its docs, proposals for how to build each
piece, and running the checks.

The site changes without a deploy (every word is edited live in Notion) and
turns through four seasons, each with its own colours and motion. What keeps
that safe:

- every pull request runs types, lint, the unit tests and an end-to-end
  smoke set, and the whole end-to-end suite runs every night, checking every
  page for accessibility in all four seasons on a phone and a laptop
  ([`.github/workflows/checks.yml`](.github/workflows/checks.yml));
- a test is checked by breaking the code it covers and watching it fail;
- the docs in [`docs/`](docs) change with the code, and say why each rule
  exists;
- Dependabot proposes dependency updates weekly, each at least two weeks old
  ([`.github/dependabot.yml`](.github/dependabot.yml));
- pages are built to WCAG 2.2 AA, analytics wait for a visitor's yes, and a
  film loads its player only when play is pressed.

Where to start:

- [`CLAUDE.md`](CLAUDE.md): the standing rules, each with its reason;
- [`docs/accessibility.md`](docs/accessibility.md): the standard, what
  checks it, and what a person still has to check;
- [maewills/denot_portfolio#116](https://github.com/maewills/denot_portfolio/pull/116):
  a security review's findings, fixed, each with a test shown to catch it;
- [`docs/seasons.md`](docs/seasons.md): how four seasons share one set of
  pages.

## Running it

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
npm run readme-images  # photograph the site for this README, from denot.app or --url (docs/images)
npm run build
```

The TypeScript scripts (`frames`, `brand`, `pictures`, `readme-images`, `season:*`,
`notion:seed-copy`, `notion:page-body`) all start from `scripts/cli.ts`, which names the script
to run; each script only exports its `main`, so a test can import it safely.

### Settings

None is needed to build: without the Notion pair, Field Notes is empty and
every word comes from the code. On Vercel they go under Settings,
Environment Variables; on your own machine, in `.env.local` (git ignores
every `.env` file).

| Setting | What it is for | More |
| --- | --- | --- |
| `NOTION_TOKEN` | The Notion integration's secret, with Read content only. Server-only: never prefix it with `NEXT_PUBLIC_` | [field-notes.md](docs/field-notes.md) |
| `NOTION_DATABASE_ID` | The 🎃db database: its link (Share, Copy link) or its ID | [field-notes.md](docs/field-notes.md) |
| `NOTION_WEBHOOK_SECRET` | Optional. Changes in seconds: the verification token Notion sends to `/api/notion-webhook` | [field-notes.md](docs/field-notes.md#updates-in-seconds-webhooks) |
| `REVALIDATION_SECRET` | Optional. Changes in seconds from a Notion "Send webhook" automation, or by hand, through `/api/revalidate` | [field-notes.md](docs/field-notes.md#updates-in-seconds-webhooks) |
| `MEDIA_SIGNING_KEY` | Optional. Signs picture addresses (`/media/…`); unset, a key is derived from `NOTION_TOKEN` | [field-notes.md](docs/field-notes.md) |
| `NOTION_SEED_TOKEN` | Only for `npm run notion:seed-copy`, on your own machine: an integration with Insert content, so the site's own token stays read-only. Never on Vercel | [site-copy.md](docs/site-copy.md) |
| `NEXT_PUBLIC_ANALYTICS_FORCE` | `true` runs analytics on localhost; otherwise they run on denot.app only | [analytics.md](docs/analytics.md) |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Optional. The codes Google Search Console and Bing Webmaster Tools give (HTML tag method); unset, no tag is written | [seo.md](docs/seo.md) |

The tests set their own stand-ins (`NOTION_API_BASE_URL`,
`POSTHOG_INGEST_STAND_IN`, `BANDCAMP_STAND_IN`); never set those on a live
deployment. `src/lib/settings-doc.test.ts` fails when the code reads a
setting this table doesn't name, or the table names one the code no longer
reads.

Where the code lives, and which way its packages may import one another:
**[docs/architecture.md](docs/architecture.md)**. Components no page draws
any more, and the commit to bring each back: [docs/retired.md](docs/retired.md).

CI (`.github/workflows/checks.yml`) runs the types, lint and unit tests on every pull request and every push to main (a branch is checked through its pull request, so each check shows once). A pull request also runs the end-to-end smoke set: the tests tagged `@smoke` (every page, consent and analytics, what Notion sets, the book), about three minutes, as long as the unit tests, so a pull request is checked in minutes. The whole suite, some fifteen minutes, runs every night on main and by hand (Actions, Checks, Run workflow, on any branch; its result shows on that branch's pull request). A draft pull request runs the unit tests alone. One that changes only the docs runs both, since the unit tests read the docs (their links, the README's pictures, the security policy). On GitHub, a ruleset keeps `main` to pull requests whose two checks pass (Types, lint and unit tests; End-to-end (smoke)), with no force pushes and no deleting it. The suite needs no secrets: it builds against the stand-in Notion and PostHog. When it fails, what failed is kept as the run's `e2e-results` artifact for a week.

## Every word is edited in Notion

Every word on the site is a **Site Copy** row in the **🎃db** Notion
database. That includes page titles, share text and share pictures, the
privacy and terms pages. Change a row's **Text** and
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
in Notion ([docs/field-notes.md](docs/field-notes.md#people)). The site's own
words carry no em dashes; a Field Note keeps every dash as written
([docs/site-copy.md](docs/site-copy.md)).

[![A chapter of the Art page: two of Birdie Jung's tracks, each hung in a carved wooden frame of its own, one near black and one carved with leaves, beside the chapter's name and a link to Bandcamp](docs/images/art-frames.webp)](https://denot.app/art)

On [Art](https://denot.app/art) every picture hangs in a carved wooden frame
of its own: oak, walnut, mahogany, ebonised pear, chestnut, cherry, pine and
a walnut oval. Midori Note's film and each of Birdie Jung's tracks hang in
one too, played from YouTube or Bandcamp only when pressed. Pictures uploaded
to a chapter's Art row in Notion hang in place of the code's drawings
([docs/site-copy.md](docs/site-copy.md#pictures-of-the-work-and-the-art)).
The frames are drawn in code and rendered to pictures with `npm run frames`;
**[docs/frames.md](docs/frames.md)** covers changing one and adding one.

The link-in-bio page stands in the home page's opening landscape, cut into
five layers that move in parallax with the mouse, an Android phone's tilt
and the scroll; its buttons are slips of paper that deal in and catch the
light. **[docs/links.md](docs/links.md)** covers what moves and how.

Denot's logo is the purple bookplate stamp, **From the library of · Denot ·
London**, which is also the favicon and the home-screen icon. The logo files
are in `public/brand` (served at `denot.app/brand/`);
**[docs/brand.md](docs/brand.md)** covers what each file is for and how to
change the stamp.

**[docs/seo.md](docs/seo.md)** covers changing a fact, adding pictures, the
rules the site keeps (one public email address, no figures for client work)
and the steps only Megan can take.

## Field Notes (the blog, written in Notion)

[denot.app/field-notes](https://denot.app/field-notes) is written in Notion, using
[REPO THEM](https://github.com/maewills/repo-them-cms)'s Notion system. To add a note:

1. In the **🎃db** database, add a row with **Kind = Post**.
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

[Settings](#settings) lists every setting.

## Selected Work (the book on the homepage)

[![The Selected Work book open at its first spread: Starboard Manifest's home screen on a laptop and a phone on the left page, beside a vintage storybook girl dressed as a witch, with a black cat, and its name, line and problem on the right page, with the page numbers I to VI underneath](docs/images/book.webp)](https://denot.app/#work)

The `#work` section is a book that fills the section: each project is a spread
(one page on a phone) and moving between projects turns a page, by a click, a
drag or swipe, the arrow keys or the controls underneath. "Read the case
study" opens `/work/<id>`: as a panel over the book when clicked from the
site, and as a full page when the address is opened directly. Every word, the
book's order and each project's screenshots are set in Notion.
**[docs/selected-work.md](docs/selected-work.md)** covers the words, the
order, adding a project or other work, screenshots, links out and the code.

## Seasons

<table>
  <tr>
    <td><img src="docs/images/season-autumn.webp" width="440" alt="The home page in autumn, as it was drawn: an amber wood with maple leaves falling"></td>
    <td><img src="docs/images/season-winter.webp" width="440" alt="The home page in winter: the same wood in frosted blue and grey, with snow falling"></td>
  </tr>
  <tr>
    <td><img src="docs/images/season-spring.webp" width="440" alt="The home page in spring: the wood in fresh green, with blossom petals drifting"></td>
    <td><img src="docs/images/season-summer.webp" width="440" alt="The home page in summer: the wood in warm yellow-green, with dandelion seeds floating"></td>
  </tr>
</table>

The site opens in autumn, exactly as it was drawn. A picker in the nav
lets a visitor switch to winter, spring or summer, and a **Festive**
switch, the lightbulb in the home page's corner, adds decorations inside
the landscapes (a pair of eyes in the trees, glowing jack-o'-lanterns and a
bat in autumn; Christmas lights blinking in a pattern; a tree in heavy
blossom lit as for yozakura, with paper lanterns and glittering dew;
fireflies). Outside autumn, a vintage bookmark under the picker offers
today's season once; a visitor who changes season then opens every visit in
the season outside. It is all kept in the visitor's browser and never sent
anywhere.

- **Autumn never changes.** Every colour is a token whose autumn value is the
  literal it replaced; other seasons override tokens. Tests hold this.
- **Colours** per season are in `src/lib/season/tokens/palette.ts`. After changing
  one, or adding a colour token, run `npm run season:tokens`.
- **Your own artwork** (seasonal piles, character outfits, landscapes) drops
  in without code changes beyond listing the file.

[docs/seasons.md](docs/seasons.md) explains all of it: what a visitor sees,
previewing and following the seasons, what each season changes, and how.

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
pencilled words. They are fetched from Google Fonts once, at build time, and
shipped with the site, so no visitor's browser asks Google for anything.
**[docs/type.md](docs/type.md)** covers how they are set and how to add a
weight, a style or an axis.

## Analytics

Two tools, PostHog (EU Cloud) and Google Analytics 4, both **opt-in**:
nothing loads, no cookies are set and nothing is sent until a visitor clicks
**Accept All** in the cookie banner, and "Cookie settings" takes it back,
deleting what either tool kept. Data is sent from denot.app only, and
PostHog's traffic goes through the site's own `/ingest`.
**[docs/analytics.md](docs/analytics.md)** covers how consent behaves, every
custom event, the one-time dashboard setup, checking it works, telling who
reloaded a page, and the tests.

## The docs

| Doc | What it covers |
| --- | --- |
| [architecture.md](docs/architecture.md) | Where the code lives, and which way its packages may import one another |
| [site-copy.md](docs/site-copy.md) | Every word in Notion: finding a slot, what is safe to empty, adding a slot |
| [field-notes.md](docs/field-notes.md) | The blog: setting it up, every property, webhooks, troubleshooting |
| [selected-work.md](docs/selected-work.md) | The book on the homepage, its order and its case studies |
| [seasons.md](docs/seasons.md) | The four seasons and Festive: what each changes and how |
| [frames.md](docs/frames.md) | The Art page's carved wooden frames |
| [links.md](docs/links.md) | The link-in-bio page's parallax landscape |
| [brand.md](docs/brand.md) | The bookplate stamp, the logo files and the icons |
| [nav.md](docs/nav.md) | The nav on a desktop and the contents-page menu on a phone |
| [entrances.md](docs/entrances.md) | What comes in by script, without a flash |
| [title-flight.md](docs/title-flight.md) | The home page's title, which flies up into the nav on the first scroll |
| [type.md](docs/type.md) | The three typefaces, served from the site itself |
| [accessibility.md](docs/accessibility.md) | WCAG 2.2 AA: what is checked, and what a person still has to check |
| [performance.md](docs/performance.md) | Pictures, fonts, the security headers, the analytics proxy, and what was measured |
| [analytics.md](docs/analytics.md) | PostHog and GA4, consent, every custom event |
| [seo.md](docs/seo.md) | What search engines and assistants are told, and the rules the site keeps |
| [retired.md](docs/retired.md) | Components no page draws any more, and how to bring one back |

## Copyright

© 2026 Megan Aileen Williams. All rights reserved.

The code, the words and the artwork here are public to read, not to reuse:
no licence is given to copy, change or share them, in whole or in part.
GitHub's terms let anyone view this repository and fork it on GitHub;
anything beyond that, ask first at hello@denot.app. The open-source
packages and typefaces the site uses keep their own licences.
