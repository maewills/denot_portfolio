# Development

Running the site on your own machine, what it can be set with, and how
every change is checked. The README is the front page; this is the
workshop.

## Running it

```bash
npm install
npm run dev          # http://localhost:3002
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests: analytics, Field Notes, site copy, Selected Work, the pages about Megan and the frames on Art (Playwright, builds the site)
npm run test:e2e:smoke  # the end-to-end smoke set a pull request runs (tests tagged @smoke)
npm run notion:fake  # a stand-in Notion with sample notes, for working on Field Notes
npm run notion:seed-copy -- --dry-run   # what the Notion database is missing of the site's words
npm run frames       # render the Art page's carved wooden frames (frames.md)
npm run brand        # draw the logo files and the favicons from the bookplate stamp (brand.md)
npm run pictures     # encode the landscapes, the moon, autumn's leaves and piles and the slider's sign to WebP (performance.md)
npm run links:scene  # cut the landscape behind /links into parallax layers (links.md; needs Python with Pillow, NumPy, SciPy)
npm run readme-images  # photograph the site for the README, from denot.app or --url (docs/images)
npm run build
```

The TypeScript scripts (`frames`, `brand`, `pictures`, `readme-images`, `season:*`,
`notion:seed-copy`, `notion:page-body`) all start from `scripts/cli.ts`, which names the script
to run; each script only exports its `main`, so a test can import it safely.

Before a change goes up: `npx tsc --noEmit`, `npm run lint` and
`npx vitest run`, and for a change to a page, its motion or how Notion is
read, the end-to-end specs that cover it and the smoke set
([`CLAUDE.md`](../CLAUDE.md), "Working rules").

## Settings

None is needed to build: without the Notion pair, Field Notes is empty and
every word comes from the code. On Vercel they go under Settings,
Environment Variables; on your own machine, in `.env.local` (git ignores
every `.env` file).

| Setting | What it is for | More |
| --- | --- | --- |
| `NOTION_TOKEN` | The Notion integration's secret, with Read content only. Server-only: never prefix it with `NEXT_PUBLIC_` | [field-notes.md](field-notes.md) |
| `NOTION_DATABASE_ID` | The 🎃db database: its link (Share, Copy link) or its ID | [field-notes.md](field-notes.md) |
| `NOTION_WEBHOOK_SECRET` | Optional. Changes in seconds: the verification token Notion sends to `/api/notion-webhook` | [field-notes.md](field-notes.md#updates-in-seconds-webhooks) |
| `REVALIDATION_SECRET` | Optional. Changes in seconds from a Notion "Send webhook" automation, or by hand, through `/api/revalidate` | [field-notes.md](field-notes.md#updates-in-seconds-webhooks) |
| `MEDIA_SIGNING_KEY` | Optional. Signs picture addresses (`/media/…`); unset, a key is derived from `NOTION_TOKEN` | [field-notes.md](field-notes.md) |
| `NOTION_SEED_TOKEN` | Only for `npm run notion:seed-copy`, on your own machine: an integration with Insert content, so the site's own token stays read-only. Never on Vercel | [site-copy.md](site-copy.md) |
| `NEXT_PUBLIC_ANALYTICS_FORCE` | `true` runs analytics on localhost; otherwise they run on denot.app only | [analytics.md](analytics.md) |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Optional. The codes Google Search Console and Bing Webmaster Tools give (HTML tag method); unset, no tag is written | [seo.md](seo.md) |

The tests set their own stand-ins (`NOTION_API_BASE_URL`,
`POSTHOG_INGEST_STAND_IN`, `BANDCAMP_STAND_IN`); never set those on a live
deployment. `src/lib/settings-doc.test.ts` fails when the code reads a
setting this table doesn't name, or the table names one the code no longer
reads.

## How a change is checked

CI (`.github/workflows/checks.yml`) runs the types, lint and unit tests on
every pull request and every push to main (a branch is checked through its
pull request, so each check shows once). A pull request also runs the
end-to-end smoke set: the tests tagged `@smoke` (every page, consent and
analytics, what Notion sets, the book), about three minutes, as long as the
unit tests, so a pull request is checked in minutes. The whole suite, some
fifteen minutes, runs every night on main and by hand (Actions, Checks, Run
workflow, on any branch; its result shows on that branch's pull request),
checking every page for accessibility in all four seasons on a phone and a
laptop. A draft pull request runs the unit tests alone. One that changes
only the docs runs both, since the unit tests read the docs (their links,
the README's pictures, the security policy). The suite needs no secrets: it
builds against the stand-in Notion and PostHog. When it fails, what failed
is kept as the run's `e2e-results` artifact for a week.

On GitHub, a ruleset keeps `main` to pull requests whose two checks pass
(Types, lint and unit tests; End-to-end (smoke)), with no force pushes and
no deleting it.

What else holds every change:

- a test is checked by breaking the code it covers and watching it fail;
- the docs change with the code, and say why each rule exists;
- LICENSE repeats the README's Copyright word for word, so GitHub shows
  the terms beside the repository, and package.json gives no licence
  (`UNLICENSED`); change them together (`src/lib/licence.test.ts`);
- Dependabot proposes dependency updates weekly, each at least two weeks old
  ([`.github/dependabot.yml`](../.github/dependabot.yml));
- the last security review's findings were each fixed with a test shown to
  catch it:
  [maewills/denot_portfolio#116](https://github.com/maewills/denot_portfolio/pull/116).

A security problem is reported privately, never in an issue:
[SECURITY.md](../SECURITY.md) says how.

## The docs

| Doc | What it covers |
| --- | --- |
| [architecture.md](architecture.md) | Where the code lives, and which way its packages may import one another |
| [site-copy.md](site-copy.md) | Every word in Notion: finding a slot, what is safe to empty, adding a slot |
| [field-notes.md](field-notes.md) | The blog: setting it up, every property, webhooks, troubleshooting |
| [selected-work.md](selected-work.md) | The book on the homepage, its order and its case studies |
| [seasons.md](seasons.md) | The four seasons and Festive: what each changes and how |
| [frames.md](frames.md) | The Art page's carved wooden frames |
| [links.md](links.md) | The link-in-bio page's parallax landscape |
| [brand.md](brand.md) | The bookplate stamp, the logo files and the icons |
| [nav.md](nav.md) | The nav on a desktop and the contents-page menu on a phone |
| [entrances.md](entrances.md) | What comes in by script, without a flash |
| [title-flight.md](title-flight.md) | The home page's title, which flies up into the nav on the first scroll |
| [type.md](type.md) | The three typefaces, served from the site itself |
| [accessibility.md](accessibility.md) | WCAG 2.2 AA: what is checked, and what a person still has to check |
| [performance.md](performance.md) | Pictures, fonts, the security headers, the analytics proxy, and what was measured |
| [analytics.md](analytics.md) | PostHog and GA4, consent, every custom event |
| [seo.md](seo.md) | What search engines and assistants are told, and the rules the site keeps |
| [retired.md](retired.md) | Components no page draws any more, and how to bring one back |
