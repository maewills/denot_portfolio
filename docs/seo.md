# Being found: Megan Aileen Williams on Google and in AI answers

The site is built so that search engines and AI assistants can tell who
Megan Aileen Williams is: a founder, builder, designer and artist. This page
covers what the site does, how to change it, and the part only Megan can do.

- [What the site does](#what-the-site-does)
- [Changing a fact](#changing-a-fact)
- [Adding pictures](#adding-pictures)
- [Rules the site keeps](#rules-the-site-keeps)
- [Who is who in the structured data](#who-is-who-in-the-structured-data)
- [The sister sites](#the-sister-sites)
- [How a page shows in search results](#how-a-page-shows-in-search-results)
- [What only you can do](#what-only-you-can-do)
- [Checking it works](#checking-it-works)

## What the site does

| Page | What it is for |
| --- | --- |
| [`/about`](https://denot.app/about) | The official profile. Full name, a one-sentence bio, a box of ways to reach her (`hello@denot.app`, GitHub, LinkedIn, Threads), the four roles, plain questions and answers, and a postscript leading to Field Notes. Every profile is in its footer, its `rel="me"` links and its structured data. Structured data points here as "the page about this person". |
| [`/cv`](https://denot.app/cv) | The CV: scannable, and tidy when printed from the browser. Its contact line links LinkedIn and GitHub by their marks and handles on screen, and prints their addresses. |
| [`/work`](https://denot.app/work) | The portfolio, grouped by theme, a plate for every piece of work, each leading to its case study at `/work/<id>`: the six Selected Work studies, and a shorter one for the rest (the client work, The Sailor's Oracle, World Zombie Day). Client work's studies are left out of the sitemap and of search (rule 2). Client work written up in Field Notes also links to that note under its pictures. |
| [`/art`](https://denot.app/art) | Image-making, dance, World Zombie Day: London, fiction, and her art elsewhere: Midori Note, her YouTube channel, a film of it playing in its frame, Birdie Jung, her music on Bandcamp, each of her tracks playing in a frame of its own, and her Etsy shop, whose addresses the page's structured data gives as its `relatedLink` and `/llms.txt` links. A chapter whose Art row in Notion is unticked is off the page, and out of both. |
| [`/links`](https://denot.app/links) | The link-in-bio page for social profiles. `/maewills` redirects to it. |
| [`/sponsor`](https://denot.app/sponsor) | Buy her a coffee (Ko-fi or GitHub Sponsors, each once its address is in Notion; Ko-fi's button opens Ko-fi's own panel in a popup), sponsor REPO THEM (on GitHub Sponsors; no button opens an email), or get involved with The Dead Good Club and Mobile Free Mondays on their own sites. REPO THEM's case study sends "Sponsor this project" to GitHub Sponsors; The Dead Good Club's and Mobile Free Mondays' studies say how to join in. Clicks are counted as `support_clicked`. It was `/support` until it was renamed, so it would not read as a helpdesk; `/support` still leads here, by a permanent redirect, so search engines move its standing to `/sponsor`. |
| [`/llms.txt`](https://denot.app/llms.txt) | The same facts as plain text, for AI assistants. |

Every page carries structured data (schema.org JSON-LD) naming the same
person, with the same id. Each case study adds the work it tells of
(a `CreativeWork` made by her, with its kind, year, pictures and live
site) and the trail to it from `/work`; client work's studies add none
(rule 2). A page with no share picture in Notion shares a card drawn from
her name and roles (`/opengraph-image`); a picture in a `meta.*.image` row
replaces it. A Field Note with no cover shares a card drawn from its own
title, byline and date (`/field-notes/<slug>/share-card`), unless
`meta.field-notes.image` is set; a share also names the page's own address
(`og:url`) and says the site is in British English (`en_GB`, `OG_LOCALE`
in `src/lib/site-url.ts`). `robots.txt` lets search engines and the AI assistants'
crawlers in, and `sitemap.xml` lists every page.

**One address per page.** `/about/` leads to `/about`, and so on for every
page, by a permanent redirect (`next.config.ts`), so search engines never
count the same page twice. PostHog's `/ingest/` and the site's `/api/`
paths are left alone. `/index`, which Next answers with the home page, leads
to `/` the same way. Every page names its own address as its canonical; the
site's base metadata, which every page inherits, names none, so a page that
sets none (the 404, the style sample) is never filed as the home page
(`src/lib/seo/metadata.ts`). `e2e/site-pages.spec.ts` holds every address in
the sitemap to one canonical, its own, and every address with no page to a
404 with none.

`/portfolio` now redirects to `/work`, so old links keep working and the
credit for the portfolio comes to denot.app. That redirect is temporary on
purpose, so browsers don't hold it if the portfolio moves again.

A Knowledge Panel cannot be applied for. Google makes one when it finds the
same facts about a person in several independent places. The site is one of
those places, and the one you control. The rest is the checklist below.

## Changing a fact

Like every word on the site, the words on these pages are Site Copy rows in
Notion ([site-copy.md](site-copy.md)). Change a row, tick it, and the site
follows within a minute. The words in the code are the fallback for a row
that is unticked or missing.

| To change | Notion rows starting with | The fallback lives in |
| --- | --- | --- |
| Her name, everywhere | `meta.site.author` | `src/lib/copy/site-copy.ts` |
| Bio, roles, the four facets, the questions, each profile's words | `profile.` | `src/lib/site/person.ts` |
| CV: intro, experience, skills, education | `cv.` | `src/lib/site/cv.ts` |
| The Work page's themes, and the work outside Selected Work (its plate and shorter case study) | `portfolio.` | `src/lib/site/portfolio.ts` |
| A case study | `book.project.<project>.` | `src/lib/site/projects.ts` |
| The Art page | `art.` | `src/lib/site/art.ts` |
| The buttons on `/links` | `links.item.` | `src/lib/site/links.ts` |

What is not words stays in the code: a profile's address, which theme a
project is filed under, the order of the `/links` buttons, the pictures.

**New rows.** These pages added about 330 slots. Run
`npm run notion:seed-copy` to add a row for each ([site-copy.md](site-copy.md#seeding-the-database)).
Until you do, the site shows the code's words.

**Rows that already exist.** Eight slots that were already in Notion have new
words in the code. If their rows are ticked, Notion's older words still win,
so edit the rows (or untick them):

| Row | New words |
| --- | --- |
| `meta.site.author` | Megan Aileen Williams |
| `meta.site.title` | Denot · AppCraft for the Strange, by Megan Aileen Williams |
| `meta.site.description` | Denot is the London studio of Megan Aileen Williams, product, UX and web designer: carefully considered apps, websites, and digital worlds. |
| `meta.site.keywords` | Megan Aileen Williams, Megan Williams, product designer London, UX designer, web designer, founder, Denot, Starboard Manifest, The Dead Good Club, digital experience design, learning experience design |
| `jsonld.person.alternateNames` | Megan Williams |
| `nav.links.work` | Work |
| `about.body.1` | Led by Megan Aileen Williams, working across concept, product design, and development, Denot is hands-on from first framing through to shipped product. |
| `footer.copyright` | © 2026 Megan Aileen Williams. Made with intention. |

Six rows are no longer read and can be deleted: `meta.site.twitter`,
`jsonld.person.jobTitle` (now `profile.jobTitle`),
`nav.links.experienceDesign`, `footer.links.portfolio`,
`footer.links.github` and `footer.links.linkedin` (the footer now takes each
profile's name from `profile.social.*.label`). So are eight of the About
page's old facts, since its box gives only the ways to reach her:
`profile.ui.facts.name`, `.aka`, `.handle`, `.handleValue`, `.based`,
`.work`, `.founder` and `.founderValue`. The facts are still told: her
name, other names, job title and city reach search engines and `/llms.txt`
from `meta.site.author`, `jsonld.person.alternateNames`, `profile.jobTitle`
and `profile.ui.facts.basedValue` (also the title page's imprint), and what
she founded is in her tagline and the Founder facet.
`profile.ui.quoteBy` ("In her words", once under the About page's quote) is
read no more either: the quote is hers without a label. Nor are
`jsonld.app.name` and `jsonld.app.os`, the app's name and systems in the
structured data every page carried (see
[Who is who](#who-is-who-in-the-structured-data)).

After changing a fact about yourself, set `FACTS_UPDATED` in
`src/lib/site/person.ts` to today's date, and make the same change on
GitHub, LinkedIn, Threads and Bluesky. Search engines trust facts that agree
everywhere.

To add a profile (Instagram, say), add an entry to `PROFILES` in
`person.ts`. It then appears in structured data, `/links` and `/llms.txt`,
and as an icon in the footer (add its mark to
`src/components/SocialIcon.tsx`). Give it `primary: true` to put it in the
About page's box of ways to reach her and among the "Follow" buttons under
each field note.

## Adding pictures

**A portrait.** Upload it to the **Image** of your Person row in Notion,
**Megan Aileen Williams** (Kind: Person), square and at least 1200px; set
**Cover Position** if the face is not in the middle. Within a minute it is the
title page of `/about`, the avatar on `/links`, the picture under your Field
Notes and the `image` in every page's structured data. Use the same photo as
on LinkedIn. (`PERSON.image` in `person.ts`, a file under `public/`, is used
only while the row has none.)

**The work's words.** A work's name, type, line, year, role, client, link
and chapter are on its Work row in Notion (Title, Work Type, Description,
Year, Role, Client, Link, Theme), and reach its share card, structured data
and `llms.txt` with everything else. See
[A piece of work's own row](site-copy.md#a-piece-of-works-own-row).

**Pictures of the work.** Upload them to the work's row in Notion (Kind:
Work): **Desktop Image** for the computer's frame, **Mobile Image** for the
phone's. They show in the book, the case study and on `/work` within a
minute, in place of the files in `public/work` that `src/lib/site/projects.ts`
and `portfolio.ts` name. Reword the frame's alt text in its Site Copy row
(`book.project.<id>.shot.desktop`…). See
[Pictures of the work and the art](site-copy.md#pictures-of-the-work-and-the-art).

**Giving more work a case study.** Add it to `src/lib/site/projects.ts` and it
gets a page at `/work/<id>` and a place in the book. Then remove its entry
from `ENTRIES` in `src/lib/site/portfolio.ts`, add its id to a theme's
`projects` there, and point its line in `CV_WORK` at the new id.

**The Art page.** Upload pictures to the chapter's row in Notion (Kind: Art,
Slug `drawings`, `dance`, `world-zombie-day`, `fiction`, `youtube`, `music` or `etsy`): **Desktop Image**,
and **Mobile Image** for a phone's cut, with their captions and `Alt:` lines
in its **Text**. In Image-making they take the drawings' place; in another
chapter the drawn plate gives way. (Or put files in `public/art/` and add them
to a section's `pictures` in `art.ts`.)

## Rules the site keeps

Tests fail if these are broken (`src/lib/seo/site.test.ts`,
`e2e/site-pages.spec.ts`).

1. **`hello@denot.app` is the only address shown.** No personal address
   anywhere in `src/`, `docs/` or the README. No phone number, street
   address or date of birth.
2. **Client work is low key.** For entries marked `clientWork: true`, and
   for jobs on the CV that were not your own ventures: no percentages,
   scores, head-counts or reach, and outcomes in words only. Client work's
   case study names its client once, in its facts; its page title and share
   card name the kind of work instead ("Learning programme: case study -
   Denot", `meta.work.client.title`), and the page asks search engines to
   leave it out (`noindex`, `src/lib/seo/metadata.ts`) and is not in the
   sitemap. The tests check the code's words; keep to the rule in Notion too.
3. **Education has no years.**

### One of each head tag

Next streams each page's head tags (title, description, canonical, Open
Graph) beside the page, in a Suspense boundary of their own, and React
hoists them into `<head>`; React owns them only once that boundary has
hydrated. A link pressed before then (a tap on a slow phone as the page
wakes) is replayed as a navigation as soon as the link hydrates, and the
boundary is thrown away still dehydrated: the first page's tags stay in the
head for good, beside the next page's. Two canonicals, the old one first,
which is the one a phone's Share button reads. `HeadKeeper` (in the root
layout, `src/components/providers/HeadKeeper.tsx`) takes them out after each
navigation: a tag the server sent, that React does not own, and whose place
a tag React does own has taken (`src/lib/seo/head-orphans.ts`). A tag nobody
replaced stays, so the season's theme colour, which script keeps and React
never draws, is never touched. `e2e/field-notes.spec.ts` presses a card
with the processor slowed six times to make the race happen, and checks the
note has one title, one canonical and one `og:type`.

### AI crawlers

`src/app/robots.ts` names the AI crawlers and lets them in. That is what
gets the site into answers from ChatGPT, Claude, Perplexity, Gemini and
Copilot. It also lets those companies train on the site's text. To allow AI
search but not training, give the training crawlers their own rule:

```ts
{ userAgent: ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot"], disallow: "/" },
```

and remove them from `AI_CRAWLERS`.

## Who is who in the structured data

Each page's structured data names three things, each with one id that every
page and the sister sites use (`src/lib/seo/jsonld.ts`):

| Id | Who |
| --- | --- |
| `https://denot.app/#megan-williams` | Megan Aileen Williams. Her page is `/about`. |
| `https://denot.app/#organization` | Denot, the studio. Its logo is `/brand/denot-stamp.png` (`LOGO` in `src/lib/site/person.ts`). |
| `https://denot.app/#website` | denot.app itself. |

What a page is not about stays off it: these three are on every page, so
nothing else is. Starboard is described by its own site, as a
`MobileApplication` with its prices, under `https://www.starboardmanifest.com/#app`;
Starboard's case study names it by that id (`about`, from `graphId` on its
site in `src/lib/site/projects.ts`). Described here on every page, it was an
invalid Software App item in Search Console on each one, since Google asks
an app's markup for its price and its ratings, and this site shows neither.
If starboardmanifest.com changes its id, change `STARBOARD_ID` in
`src/lib/site/person.ts`.

`sameAs` means "another page about this same one". So her `sameAs` lists
her own profiles (`PROFILES` in `person.ts`) and nothing else: not
Starboard's site, which is about the app, and is named as her work instead.
The studio has no `sameAs` until it has profiles of its own (a Companies
House entry, a LinkedIn company page): add them to the Organization in
`jsonld.ts` then. A test holds both to this (`src/lib/seo/metadata.test.ts`).

## The sister sites

Her other sites tell search engines and assistants who made them. They
name her with the same id, so all of it is read as one person's work:

| Site | Repository | How it names her |
| --- | --- | --- |
| [starboardmanifest.com](https://www.starboardmanifest.com) | | By `https://denot.app/#megan-williams`, linking here. |
| [repo-them.denot.app](https://repo-them.denot.app) | `maewills/repo-them-cms` | As the template's maker, by the same id (`MAKER.id` in `lib/site.ts`), her `url` `denot.app/about`. It was `https://denot.app/#person` until 11 December 2026. |
| [deadgoodclub.com](https://deadgoodclub.com) | `maewills/dgc` | As the club's `founder`, by the same id (`lib/founder.ts`); the footer credits her, linked to `denot.app/about`. |
| [mobilefreemondays.com](https://www.mobilefreemondays.com) | `maewills/mfm` | As the campaign's `founder`, by the same id (`FOUNDER` in `lib/seo.ts`); the footer credits her, linked to `denot.app/about`. |

The last three changes are on the branch `claude/vibrant-dirac-mvbdpm` in
each repository, made on 11 December 2026, and reach the sites once merged.
The founder is on each page as well as in the data: structured data says
only what a reader can see. If this site's id for her ever changes
(`PERSON_ID`, `src/lib/site/person.ts`), change it in all four.

A new site of hers names her the same way, inside its Organization:

```json
"founder": {
  "@type": "Person",
  "@id": "https://denot.app/#megan-williams",
  "name": "Megan Aileen Williams",
  "url": "https://denot.app/about"
}
```

Off the sites: Starboard's Product Hunt page and its press kit and case
study on Notion credit "Megan Williams" and do not link here. Use the full
name, and link `denot.app/about`.

## How a page shows in search results

A result shows a page's title and its description: about 60 characters of
the title and about 160 of the description, cut with "..." after that.
Under about 50 characters, a description says too little, and Google
writes its own from the page. So, for every Site Copy row named
`meta.*.title` or `meta.*.description`, and every Field Note's title and
Description:

- **a description of 50 to 160 characters** that says what is on the page;
- **a title whose own words come first**, so a cut takes only the end
  ("· Field Notes · Denot"), never the words that say what the page is.

`src/lib/seo/metadata.test.ts` holds the code's words to this: every
page's description, every case study's (made from its hook or tagline) and
every page's title. It cannot check Notion's words; those are yours.

**Rows whose words the code changed.** On 11 December 2026, at her word,
six rows in Notion took the code's newer words, so Notion and the code now
agree on them; the row is still hers to change, and wins:
`meta.privacy.description`, `meta.terms.description`,
`meta.field-notes.tag.description`, `meta.work.description` (`{sentence}`
is the work's hook with a full stop, then "A case study by Megan Aileen
Williams."), `meta.art.description` (which names the chapters added since
the row was written) and `cookie.learnMore` ("Read the privacy policy": a
link's words say where it goes).

**Field Notes, as they stand on 11 December 2026.** Every title is over 60
characters with " · Field Notes · Denot" after it, from 65 to 106; each
note's own words come first, so a cut takes the ending. To keep more of a
long title, set `meta.field-notes.note.title` to `{title} · Denot`. Every
note's Description is 111 to 158 characters: "Turning Prototypes Into
Working Experiences", 178 until 11 December 2026, is now 152.

## What only you can do

In order of how much each one matters.

1. **Make every profile say the same thing.** On GitHub, LinkedIn, Threads
   and Bluesky: the name "Megan Aileen Williams", the same photo, and
   this bio (or a shortened form of it):

   > Product, UX and web designer in London. Founder of Denot, Starboard and
   > The Dead Good Club.

   Put `denot.app/about` in each profile's website field, or `denot.app/links`
   where there is only one link. The link back is what proves the accounts
   are yours.

2. **Verify the site with Google and Bing.** On 11 December 2026 a web
   search for "Megan Aileen Williams", "denot.app" or "Denot" did not find
   the site: until a search engine is told of it, it may not be listed.
   - [Google Search Console](https://search.google.com/search-console): add
     `denot.app`, choose the HTML tag method, and put the code in a Vercel
     environment variable named `GOOGLE_SITE_VERIFICATION`. Redeploy, verify,
     then submit `https://denot.app/sitemap.xml` and request indexing for
     `/about`.
   - [Bing Webmaster Tools](https://www.bing.com/webmasters): the same, with
     `BING_SITE_VERIFICATION`. ChatGPT search and Copilot draw on Bing's
     index.

3. **Check the Threads and Bluesky addresses.** The site links to
   `threads.com/@maewills` and `bsky.app/profile/maewills.bsky.social`. If
   either is different, correct its `href` in `src/lib/site/person.ts`.

4. **Get mentioned elsewhere, under the full name.** Start with the
   places that already credit "Megan Williams" (see
   [The sister sites](#the-sister-sites)). This is what a
   Knowledge Panel depends on most. Companies House entries for Denot LTD and
   The Dead Good Club CIC, a Crunchbase profile, Starboard on Product Hunt
   and the app stores (with you named as the maker), interviews, podcasts,
   talks, guest posts. Once a few independent sources exist, create a
   [Wikidata](https://www.wikidata.org) item for yourself and one for Denot,
   citing them.

5. **Claim the panel when it appears.** Search your name; if a panel shows,
   use "Claim this knowledge panel" and sign in with the Google account that
   owns the Search Console property.

6. **Send pictures.** A portrait, UI screenshots and short screen
   recordings turn `/work` into a visual showcase.

One thing to check that has nothing to do with the site: Companies House
publishes a correspondence address for each director. If either company is
registered at your home, use a registered-office service.

**Optional.** Bluesky lets you use your own domain as your handle
(`@denot.app`), which ties the account to the site. It needs a file at
`/.well-known/atproto-did` containing your Bluesky DID.

## Checking it works

- **What a crawler sees:** `curl -s https://denot.app/about` and read the
  HTML. Everything on the page should be there without running any script.
- **Structured data:** paste a page's address into Google's
  [Rich Results Test](https://search.google.com/test/rich-results) or the
  [Schema Markup Validator](https://validator.schema.org).
- **Share card:** paste an address into LinkedIn's
  [Post Inspector](https://www.linkedin.com/post-inspector/). A note's
  drawn card is at `https://denot.app/field-notes/<slug>/share-card`.
- **One address per page:** `curl -sI https://denot.app/about/` answers
  `308` with `location: /about`.
- **AI answers:** a few weeks after the pages are indexed, ask ChatGPT,
  Claude and Perplexity "Who is Megan Aileen Williams?" and see whether they
  cite denot.app.
- **Which links people use:** `social_clicked` and `link_in_bio_clicked` in
  PostHog and GA4 ([analytics.md](analytics.md)).
