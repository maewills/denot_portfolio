# Field Notes: the blog written in Notion

**denot.app/field-notes** is written in Notion. You write a note there and tick
**Published**. Within a minute it is on the site, drawn in the site's own paper
and inks. There is no admin to log in to and no deploy to run.

The Notion side is [REPO THEM](https://github.com/maewills/repo-them-cms)'s.
It uses the same database shape, property names and conventions, so the
**🎃 Denot content** database (a copy of the REPO THEM template) works as it is.
Much of the code that reads it began as REPO THEM's own, file for file: the
Notion client, rows, blocks and links (`src/lib/notion`), the media addresses
and route (`src/lib/media`, `src/app/media`), the outbound fetch and secrets
(`src/lib/http`), the webhook routes (`src/app/api`), the feed, highlighting
and selection (`src/lib/field-notes`) and the block renderer
(`src/components/field-notes/blocks`). A fix there may be worth taking back.

- [Set it up](#set-it-up) (once)
- [Write a note](#write-a-note)
- [What each property does](#what-each-property-does)
- [Pictures and alt text](#pictures-and-alt-text)
- [What you can write with](#what-you-can-write-with)
- [How quickly the site follows](#how-quickly-the-site-follows)
- [Updates in seconds: webhooks](#updates-in-seconds-webhooks)
- [When Notion is down](#when-notion-is-down)
- [Working on it without Notion](#working-on-it-without-notion)
- [Where the code is](#where-the-code-is)
- [Troubleshooting](#troubleshooting)

## Set it up

1. **Make a Notion integration.**
   - Open [notion.so/profile/integrations](https://www.notion.so/profile/integrations).
   - Make a new **internal** integration, for example "denot.app".
   - Give it **Read content** and nothing else. The site never writes to Notion.
   - Copy its token (`ntn_…`).
2. **Connect it to the database.**
   - Open **🎃 Denot content**.
   - Under **⋯ → Connections**, add the integration.
   - Without this step, Notion tells the site there is no database.
3. **Give Vercel the two settings.** In the `denot-portfolio` project, go to
   **Settings → Environment Variables**, set these for Production (and Preview
   if you like), then redeploy:

   | Setting | Value |
   |---|---|
   | `NOTION_TOKEN` | The integration's token, from step 1 |
   | `NOTION_DATABASE_ID` | The database's link: **Share → Copy link**. The whole link works, `?v=…` and all. So does the link to a page the database sits on |

   If the logs still say Notion is not set up, they now say which variable
   and for which environment. The usual causes: the variable is not ticked
   for **Production**; it was added at team level (Shared Environment
   Variables) but not linked to this project; or it changed after the last
   deploy (a change only takes effect on the next deploy, so **Redeploy**).

   If the log says **Notion refused NOTION_TOKEN (unauthorized)**, the secret
   itself is wrong: open the integration at notion.so/profile/integrations,
   Show and Copy its secret (it starts `ntn_` or `secret_`), paste only that
   into `NOTION_TOKEN`, and redeploy. If it says Notion **can't find the
   database**, the integration isn't connected: open the database, ••• →
   Connections, and add it.

That is everything a working blog needs. Every other setting is optional
([`.env.example`](../.env.example) lists them all):

| Setting | What it is for |
|---|---|
| `NOTION_WEBHOOK_SECRET` | Changes in seconds, through a Notion integration webhook ([below](#updates-in-seconds-webhooks)) |
| `REVALIDATION_SECRET` | Changes in seconds, through a Notion "Send webhook" automation or a manual call |
| `MEDIA_SIGNING_KEY` | The key that signs picture addresses. Without it, a key is derived from `NOTION_TOKEN`; set this one if you will ever rotate the token without wanting every picture address to change |

Until `NOTION_TOKEN` and `NOTION_DATABASE_ID` are both set, Field Notes is
empty. It says "The first notes are still being written". The site builds and
works as before.

## Write a note

1. In **🎃 Denot content**, add a row and set **Kind** to **Post**. The **Post**
   template under **New ▾** does this for you.
2. Give it a **Title**, and write the note in the page itself.
3. Tick **Published**.

To take a note down, untick **Published**. To schedule one, tick **Published**
and set **Published Date** in the future. It goes live on its own that day, or
at that minute if you include a time. Nothing in Notion needs to change when it
does.

The site reads only six kinds of row from the database, and only ticked
ones:

- **Post**: a note.
- **Person**: an author (see Author below).
- **Site Copy**: every word on the site, Field Notes' own included
  ([docs/site-copy.md](site-copy.md)). For example:
  - `field-notes.intro` is the line under the Field Notes heading;
  - `field-notes.empty` is what shows when there are no notes;
  - `field-notes.card.more` is "Read the note →";
  - `field-notes.blocks.*` are the words the renderer adds, such as "Copy",
    "Contents" and "Play video".

  Edit a row's **Text** to reword it. Untick one, and the site's own wording
  is used instead.
- **Work**: a piece of work, by its **Slug**. Its **Order** is the place of
  its case study in the Selected Work book (empty: not in the book; see
  "Order, set in Notion" in the [README](../README.md#selected-work-the-book-on-the-homepage)),
  its **Desktop Image** and **Mobile Image** are the pictures in its
  computer and phone frames wherever it is shown, and its **Title**, **Work
  Type**, **Description**, **Year**, **Role**, **Client**, **Link** and
  **Theme** are its words, link and chapter
  ([A piece of work's own row](site-copy.md#a-piece-of-works-own-row)).
- **Art**: a chapter of the Art page, by its **Slug** (`drawings`, `dance`,
  `world-zombie-day`, `fiction`, `youtube`, `music`, `etsy`): its **Desktop Image** and **Mobile Image**
  are the chapter's pictures, and its **Text** their words. **Published**
  unticked takes the chapter off the Art page; **Hidden** ticked keeps it,
  with the code's pictures. A ticked Work or Art row with a new Slug adds
  work or a chapter, with no code
  ([Adding work or a chapter from Notion](site-copy.md#adding-work-or-a-chapter-from-notion)).

  Both are in [Pictures of the work and the art](site-copy.md#pictures-of-the-work-and-the-art).
- **Page**: one of the site's pages, by its **Slug** (`cv`, `about`,
  `links`, `sponsor`, `privacy`, `terms`, `art`, `work`, `home`). The row's
  page itself holds that page's words: line by line, whichever of the page
  and a slot's Site Copy row was edited last shows
  ([A page's own row](site-copy.md#a-pages-own-row)).

Nothing else in the database is fetched: no other pages, products or plans.

There is a guide in the database itself, **How to write a Field Note**, which
shows every block type. It stays unticked, so it never reaches the site.

## What each property does

| Property | What it does on the site |
|---|---|
| **Title** | The note's heading, and its card's title. |
| **Kind** | Must be **Post**. |
| **Published** | Ticked: on the site, from its Published Date when that is still to come. Unticked: off. |
| **Published Date** | The date printed, and when the note goes live. A date alone goes live at midnight UTC that day. With **Include time**, it goes live at that minute in the zone chosen. The day printed is always the day you wrote. Empty: the date the row was made. |
| **Slug** | The address: `denot.app/field-notes/<slug>`. Empty: made from the title ("Haunting the grid" → `haunting-the-grid`). If two notes share an address, the older one keeps it. |
| **Description** | One or two sentences, shown under the title, on the card, in search results and in share previews. Empty: the note's first words are used for search and shares. |
| **Tags** | Any number. Each one gets a page listing its notes (`/field-notes/tag/<tag>`). Notion's tag colours are kept, in the site's inks. |
| **Category** | Optional. Printed above the title. |
| **Featured** | Ticked: shown first and large at the top of Field Notes. **Feature Block** orders several featured notes (1 first). |
| **Cover** / **Image** | The picture on the card and at the top of the note. The page's own Notion cover comes first; otherwise the first file in **Image** is used. **Cover Position** (Top, Upper, Middle, Lower, Bottom) says where it is cropped. It is the note's share picture too; a note with neither shares `meta.field-notes.image` if it is set, else a card drawn from its title, byline and date (`/field-notes/<slug>/share-card`). |
| **Author** | The name of a **Person** row (see [People](#people)). That row's portrait, job title and bio appear under the note. Empty: Megan, from her own Person row. |
| **Font** | Notion's page style: **Serif** sets the note in the display face, **Mono** in a typewriter face. |
| **Full width** | A wider page, as Notion's own page option does. |

**Status**, **Cover Tint**, **Layout** and the plan, product and resource
properties are not read by Field Notes. Status is for you: two automations keep
it in step with Published.

Under every note, before the links to the next and previous ones, a line asks
readers who found it useful to sponsor the work, linking to
[/sponsor](https://denot.app/sponsor) (`field-notes.note.support` and
`field-notes.note.supportLink` in Site Copy).

**Dashes are yours.** A note is shown as written: its words, title,
description, captions, quotes and code keep every em dash, as does an
author's bio. The site's own words around a note (Site Copy, and this
database's description, shown as the Field Notes intro) use none, and one
typed there is taken out as it is read ([docs/site-copy.md](site-copy.md)).

## People

A **Person** row is someone who writes Field Notes. Megan has one,
**Megan Aileen Williams**, and every note with no **Author** is hers. A guest
gets one too.

| Property | What it does |
|---|---|
| **Title** | Their name, as a note's **Author** writes it. Case does not matter; Megan's is found as "Megan Aileen Williams" or "Megan Williams". |
| **Image** | Their portrait, round, in the box under their notes. Megan's is also the portrait on the About page, the avatar on `/links` and the `image` in every page's structured data. A square photo of at least 600 × 600 pixels works best. |
| **Cover Position** | Where the portrait is cut: Top, Upper, Middle, Lower or Bottom. |
| **Description** | Their job title, under their name. |
| **Author Bio** | A line or two about them, under their notes. Empty: their **Text**. |
| **Link** | Where their name goes: their own site or a profile (`https`), or a page here (`/about`). Megan's, left empty, goes to `/about`. |
| **Team Page** | Off keeps a guest to the bylines of the notes they write. |
| **Order** | Their place among people, smallest first. |
| **Published** | Ticked to be read at all. |

Until Megan's row has a picture, the About page goes without a portrait and
the rest use the site's own.

## Pictures and alt text

Upload pictures as large as you like. The site resizes each one for each
screen, sends it as WebP and caches it for a year.

Notion's API does not pass on a picture's alt text, so write it in the caption.
Add a line that starts **`Alt:`**:

```
Alt: A pencil grid on parchment under a crescent moon
The first sketch, at midnight.
```

The `Alt:` line is read to screen readers and is not shown. The rest of the
caption appears under the picture. A caption of just `Alt:` marks a picture as
decoration, which screen readers skip.

Every picture and file comes to the reader from denot.app itself
(`/media/…`), never from Notion's file host. Notion's own file addresses expire
after an hour; the site asks Notion for a fresh one when needed.

### Why pictures load fast, and when they don't

A picture's first load is the slow one. The site asks Notion where the file
is, downloads the original, resizes it and encodes it as WebP. After that,
browsers and Vercel's CDN keep the answer for a year at that address. So the
site keeps a picture's address the same for as long as the picture is:

- **An address changes only when its picture does.** Its version is a hash
  of the file's place in Notion, which stays the same when you edit a note's
  words or when Notion renews its hourly signature. Uploading a new picture
  gives it a new address.
- **Notion is asked once per note**, not once per picture. If a picture was
  replaced since, the site asks once more, and never answers a new address
  with the old picture.
- **The picture a page opens on is fetched first.** That is a note's cover,
  or the lead card on Field Notes or a tag page. It loads with the page at
  high priority. Every other picture loads as it nears the screen.
- **Each picture is made at fixed widths**: 64, 128, 256, 384, 640, 960, 1280
  and 1920 px. The browser picks one with `srcset`. Each width, and each CDN
  region, has its own first load.

**After the first deploy, check whether a deploy empties the picture cache.**

1. Open a note.
2. Copy a picture's address (it starts `/media/`) and request it twice:

   ```bash
   curl -sI "https://denot.app/media/…?w=640" | grep -i x-vercel-cache
   ```

   The second answer should say `HIT`.
3. Deploy, then request the same address again.

If it says `MISS` after a deploy, deploys are costing a round of slow first
loads. The next step is to keep the resized pictures in a cache that survives
deploys: Vercel's Runtime Cache, keyed by the address and width.

## What you can write with

These are drawn as Notion draws them, in the site's style:

- **Text:** bold, italic, strikethrough, underline, inline code, Notion's
  text and highlight colours, links, and mentions of other notes (they become
  links to those notes).
- **Headings:** Heading 1 to 4. A **table of contents** block lists them.
- **Toggle headings and toggles.**
- **Lists:** bulleted, numbered and to-do, nested.
- **Quotes**, drawn as pull quotes in the display face.
- **Callouts**, with their icon. One with no icon gets a pumpkin ✦.
- **Dividers.**
- **Code**, highlighted on the server in the site's inks, with a copy
  button. CSS, TypeScript, JavaScript, HTML, Python, Swift, Rust, Go, SQL and
  20 more languages are supported; any other shows as plain code.
- **Maths:** equations, block and inline, drawn by the browser itself (MathML).
- **Images**, with captions and alt text.
- **Videos:** YouTube and Vimeo play in place, but nothing loads from them
  until the reader presses play, with the captions added on YouTube or
  Vimeo. Uploaded videos and audio play from the site.
- **Captions for an uploaded video:** a WebVTT file (`.vtt`) added as a
  file straight after the video becomes its captions, on until the reader
  turns them off, instead of a file to download. Its name says its
  language (`talk.fr.vtt` is French; `talk.vtt` English); its caption in
  Notion, if it has one, names it in the player's menu. Add one file per
  language, one after another. A sound has no captions in a browser: put
  its transcript under it, in a toggle headed "Transcript".
  docs/accessibility.md, "Films and sounds".
- **PDFs and files**, as links to open or download.
- **Bookmarks and embeds**, as link cards.
- **Tables**, with header rows and columns.
- **Columns.**
- **Synced blocks.**
- **Link to page**, when the page is a live note.

Left out rather than half-drawn: child databases, sub-pages (their title shows,
unlinked), breadcrumbs and templates.

## How quickly the site follows

- **Within a minute** on its own. Notion is read at most once a minute for the
  whole site, whatever the traffic.
- **A second edit to a note's body within the same minute** can take up to 10
  minutes. A note's body is cached by its last-edited time, which Notion keeps
  to the minute. A webhook clears it at once.
- **Within seconds** with a webhook.

## Updates in seconds: webhooks

Either of these works; you don't need both.

**A. An integration webhook** (recommended: it refreshes only the note that
changed).

1. In [your integration's settings](https://www.notion.so/profile/integrations),
   open **Webhooks**.
2. Add a subscription to `https://denot.app/api/notion-webhook`. Subscribe to
   page and data source events.
3. Notion sends a one-time verification token. The site writes it to its log:
   in Vercel, go to **Logs** and look for
   `[notion-webhook] verification token`.
4. Paste the token into Notion to verify the subscription.
5. Set the token as `NOTION_WEBHOOK_SECRET` in Vercel, and redeploy.

From then on, every event is signed with that token. Anything unsigned or
wrongly signed is refused, and a verification token sent here is no longer
written to the log (anyone can send one). To point a new subscription at the
site, unset `NOTION_WEBHOOK_SECRET` first, then follow the steps again.

**B. A database automation.**

1. In **🎃 Denot content**, add an automation: **When** a page is edited →
   **Send webhook** to `https://denot.app/api/revalidate`.
2. Add a header `x-revalidation-secret` whose value is your
   `REVALIDATION_SECRET`.

You can also refresh by hand:

```bash
curl -X POST https://denot.app/api/revalidate -H "x-revalidation-secret: $REVALIDATION_SECRET"
```

Both routes fail closed. Without their secret set, they refuse everything.

## When Notion is down

The site shows the last notes it read from Notion, and tries Notion again on
the next request. A note already drawn stays drawn: pages are regenerated in
the background, and a failed regeneration keeps the last good page.

## Working on it without Notion

A stand-in Notion with sample notes is used by the end-to-end tests. You can
run it yourself:

```bash
npm run notion:fake
```

```bash
NOTION_TOKEN=fake NOTION_DATABASE_ID=5d1f0c0e-6a4b-4c2e-9f3a-1b2c3d4e5f60 NOTION_API_BASE_URL=http://127.0.0.1:3199 npm run dev
```

Its content is in [`e2e/support/fake-notion-data.mts`](../e2e/support/fake-notion-data.mts):

- three live notes, one using every block type;
- a draft and a note scheduled for 2099, which must never show;
- an author;
- Field Notes' intro;
- with `FAKE_NOTION_SITE_COPY` pointing at a JSON file of slots (the
  end-to-end tests write one), a Site Copy row for every slot, a few edits and
  two share pictures. `FAKE_NOTION_COPY_EDITS=0` leaves out the edits and
  pictures;
- with the edits, Page rows whose pages are the CV's, About's, the Links
  page's, the privacy page's and the home page's words, an unticked CV row,
  and a row for a page the site does not have (`e2e/notion-pages.spec.ts`
  checks what each shows, or that it never does); and a Site Copy row edited
  after the home page's body, which wins, and an unticked About paragraph,
  which comes off the home page.

## Where the code is

The Notion engine is ported from REPO THEM and cut down to posts. Each file
names the REPO THEM file it came from.

| Path | What it does |
|---|---|
| `src/lib/notion/` | Talking to Notion (API `2025-09-03`, three requests at a time, retries on 429, and every read asked again after a timeout or a passing server failure, `retry.ts`), reading rows into notes and people, the block tree, the env settings, taking em dashes out of Site Copy as it is read (`dashes.ts`) |
| `src/lib/site/author.ts` | Megan as an author: her Person row, portrait and where her name links |
| `src/lib/content/store.ts` | The one place pages ask for notes and words: cached a minute, last good answer behind it |
| `src/lib/copy/` | Site Copy: every word, by slot ([docs/site-copy.md](site-copy.md)) |
| `src/lib/field-notes/select.ts` | Which notes are live, in what order, tags, neighbours, dates |
| `src/lib/media/media.ts`, `outbound.ts`, `media-resize.ts` | Signed picture addresses, fetching them safely, resizing to WebP |
| `src/app/media/[...parts]/route.ts` | Serves pictures and files from Notion |
| `src/app/field-notes/` | The index, a note, a tag, the RSS feed |
| `src/app/api/notion-webhook`, `src/app/api/revalidate` | The two ways Notion can say something changed |
| `src/components/field-notes/blocks/` | The renderer: a note's Notion blocks, its rich text, code, equations and videos |
| `src/components/field-notes/` | The cards, the shelf, the tags, the frame and the sign-off |
| `src/app/globals.css`, the "Field Notes" section at the end | Every Field Notes style; nothing above it was changed |

Tests: `npm test` covers the engine, the renderer, the routes, the media
proxy and colour contrast. `npm run test:e2e` builds the site against the
stand-in and checks it in a browser.

## Troubleshooting

| What you see | Why, and what to do |
|---|---|
| Field Notes says "The first notes are still being written" | No note is live yet. Check **Kind** is **Post**, **Published** is ticked, and **Published Date** is not in the future. If notes are ticked, check `NOTION_TOKEN` and `NOTION_DATABASE_ID` are set in Vercel, and that you redeployed after setting them. |
| Vercel's log says `object_not_found` or "Could not find database" | The integration is not connected to the database: open **⋯ → Connections** on 🎃 Denot content. |
| Vercel's log says `unauthorized` | The token is wrong or was revoked. Copy it again from the integration. |
| A change takes a minute to appear | That is the cache; set up a [webhook](#updates-in-seconds-webhooks) for seconds. A page is drawn again in the background, so the first visit after a change can still show the page before it: look again a moment later. |
| I changed a Site Copy row but the site shows other words | The slot is also told by a Page row's page (Kind = Page, for the CV, About, Links, Sponsor, Privacy, Terms, Art, Work or the home page), and that line was edited after the row: the newest edit wins ([A page's own row](site-copy.md#a-pages-own-row)). Edit the line in the page instead, or edit the row again. Unticking a row shows the code's words, except for a line that can go, which comes off the page ([the rules](site-copy.md#the-rules)). |
| Vercel's log says "Notion did not answer in time; asking again" | Notion was slow, and the site asked again (up to three times in all). Nothing to do unless it fails every time, when the site keeps showing what it last read. |
| A picture is missing | Check it is uploaded to Notion, or is an `https` address on a public host. Addresses on private networks are refused. |
| A block is missing from a note | See [What you can write with](#what-you-can-write-with). Child databases and sub-pages are left out on purpose. |
