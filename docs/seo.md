# Being found: Megan Aileen Williams on Google and in AI answers

The site is built so that search engines and AI assistants can tell who
Megan Aileen Williams is: a founder, builder, designer and artist. This page
covers what the site does, how to change it, and the part only Megan can do.

- [What the site does](#what-the-site-does)
- [Changing a fact](#changing-a-fact)
- [Adding pictures](#adding-pictures)
- [Rules the site keeps](#rules-the-site-keeps)
- [What only you can do](#what-only-you-can-do)
- [Checking it works](#checking-it-works)

## What the site does

| Page | What it is for |
| --- | --- |
| [`/about`](https://denot.app/about) | The official profile. Full name, a one-sentence bio, a facts box, the four roles, plain questions and answers, and every profile link. Structured data points here as "the page about this person". |
| [`/cv`](https://denot.app/cv) | The CV: scannable, and printable to a two-page PDF with the button at the top. |
| [`/work`](https://denot.app/work) | The portfolio, grouped by theme. Each of the nine projects has a page of its own at `/work/<project>`. |
| [`/art`](https://denot.app/art) | Image-making, dance, World Zombie Day: London, fiction. |
| [`/links`](https://denot.app/links) | The link-in-bio page for social profiles. `/maewills` redirects to it. |
| [`/llms.txt`](https://denot.app/llms.txt) | The same facts as plain text, for AI assistants. |

Every page carries structured data (schema.org JSON-LD) naming the same
person, with the same id. The share card is generated from her name and
roles. `robots.txt` lets search engines and the AI assistants' crawlers in,
and `sitemap.xml` lists every page.

`/portfolio` now redirects to `/work`, so old links keep working and the
credit for the portfolio comes to denot.app.

A Knowledge Panel cannot be applied for. Google makes one when it finds the
same facts about a person in several independent places. The site is one of
those places, and the one you control. The rest is the checklist below.

## Changing a fact

Each fact is written once.

| To change | Edit |
| --- | --- |
| Name, roles, one-line bio, contact, profile links, the questions on `/about` | `src/lib/site/person.ts` |
| CV: intro, experience, skills, education | `src/lib/site/cv.ts` |
| A project, or which four are in the home page's book (`BOOK_ORDER`) | `src/lib/site/work.ts` |
| The Art page | `src/lib/site/art.ts` |
| The buttons on `/links` and their order | `src/lib/site/links.ts` |

After changing a fact about yourself, set `FACTS_UPDATED` in `person.ts` to
today's date, and make the same change on LinkedIn, Threads and Bluesky.
Search engines trust facts that agree everywhere.

To add a profile (Instagram, say), add an entry to `PROFILES` in
`person.ts`. It then appears in structured data, `/about`, `/links` and
`/llms.txt`. Give it `primary: true` to add it to the "Follow" buttons and
the footer.

## Adding pictures

**A portrait.** Save it as `public/megan-aileen-williams.jpg` (square, at
least 1200px) and set `image: "/megan-aileen-williams.jpg"` in `person.ts`.
It appears on `/about` and `/links` and in structured data. Use the same
photo as on LinkedIn.

**A project's screenshots.** Put the files in `public/work/<slug>/` and list
them in that project's `media` in `work.ts`:

```ts
media: [
  { src: "/work/starboard/onboarding.png", alt: "Starboard's first-run screen, asking what you want to call in", caption: "Onboarding: one question at a time.", width: 1600, height: 1000 },
],
```

The first picture replaces the drawing on the project's card. Write the alt
text as a description for someone who cannot see the picture.

**The Art page.** Put files in `public/art/` and add them to a section's
`pictures` in `art.ts`. The drawn plate for that section then gives way.

## Rules the site keeps

Tests fail if these are broken (`src/lib/site/site.test.ts`,
`e2e/site-pages.spec.ts`).

1. **`hello@denot.app` is the only address shown.** No personal address
   anywhere in `src/`, `docs/` or the README. No phone number, street
   address or date of birth.
2. **Client work is low key.** For projects marked `clientWork: true`, and
   for jobs on the CV that were not your own ventures: no percentages,
   scores, head-counts or reach, and outcomes in words only. A client's name
   stays out of page titles and share cards.
3. **Education has no years.** To show one, add `year` to the entry in
   `cv.ts` and update the test.
4. **`/merge` is not linked** from any of these pages.

### AI crawlers

`src/app/robots.ts` names the AI crawlers and lets them in. That is what
gets the site into answers from ChatGPT, Claude, Perplexity, Gemini and
Copilot. It also lets those companies train on the site's text. To allow AI
search but not training, give the training crawlers their own rule:

```ts
{ userAgent: ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot"], disallow: "/" },
```

and remove them from `AI_CRAWLERS`.

## What only you can do

In order of how much each one matters.

1. **Make every profile say the same thing.** On LinkedIn, Threads, Bluesky,
   The Dots and GitHub: the name "Megan Aileen Williams", the same photo, and
   this bio (or a shortened form of it):

   > Product, UX and web designer in London. Founder of Denot, Starboard and
   > The Dead Good Club.

   Put `denot.app/about` in each profile's website field, or `denot.app/links`
   where there is only one link. The link back is what proves the accounts
   are yours.

2. **Verify the site with Google and Bing.**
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
   either is different, correct it in `person.ts`.

4. **Get mentioned elsewhere, under the full name.** This is what a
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
  [Post Inspector](https://www.linkedin.com/post-inspector/).
- **AI answers:** a few weeks after the pages are indexed, ask ChatGPT,
  Claude and Perplexity "Who is Megan Aileen Williams?" and see whether they
  cite denot.app.
- **Which links people use:** `social_clicked` and `link_in_bio_clicked` in
  PostHog and GA4 (README, Analytics).
