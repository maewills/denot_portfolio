# Site copy: every word on denot.app, edited in Notion

Every word on the site is a row in the **🎃 Denot content** database. That
covers the home page, the nav, the footer and the cookie banner. It also
covers the privacy and terms pages and Field Notes' own labels. Page titles, descriptions, keywords,
share text and share pictures, and what search engines are told about Denot,
are rows too.

Each row is a **Site Copy** row. Its **Title** is the slot's name, for example
`hero.subtitle`. Its **Text** is the words. Change the Text and the site says
the new words within a minute, or within seconds with a
[webhook](field-notes.md#updates-in-seconds-webhooks). There is no deploy.

The system is [REPO THEM](https://github.com/maewills/repo-them-cms)'s Site
Copy, with one rule softened so the site can never go blank (see
[The rules](#the-rules)).

- [Change some words](#change-some-words)
- [The rules](#the-rules)
- [Find a slot](#find-a-slot)
- [Blanks in curly brackets](#blanks-in-curly-brackets)
- [Share pictures](#share-pictures)
- [A piece of work's own row](#a-piece-of-works-own-row)
- [A page's own row](#a-pages-own-row)
- [Pictures of the work and the art](#pictures-of-the-work-and-the-art)
- [What stays in the code](#what-stays-in-the-code)
- [Words to edit with care](#words-to-edit-with-care)
- [Seeding the database](#seeding-the-database)
- [Adding a slot (for developers)](#adding-a-slot-for-developers)
- [Where the code is](#where-the-code-is)

## Change some words

1. Open **🎃 Denot content** and filter **Kind** to **Site Copy**. A saved view
   with that filter is worth making.
2. Find the row by its Title. Searching for words you can see on the site
   works too, because the Text is searchable.
3. Edit the **Text**. Line breaks you type become line breaks on the site.
4. Leave **Published** ticked.

**No em dashes.** The site's own words use none, in its copy or its page
titles. Write a comma, a colon or a full stop instead, and a middle dot
(` · `) between the parts of a title ("Field Notes · Denot"). One typed into a
Site Copy row by habit is taken out as the site reads it, a comma in its
place (`src/lib/notion/dashes.ts`), so it never shows; but the row still holds
it, so it is better fixed there. A range of numbers keeps its en dash
(2019–2024).

This is for Site Copy rows (and the Field Notes intro, the database's
description) only. A note is writing, not site copy: its words, title,
description, captions and quotes keep every dash as written, as does an
author's bio on their Person row.

The database was seeded with all 501 slots, each ticked and holding exactly
the words the site showed before, so nothing changed on the day it was
connected.

## The rules

**Your Notion writes always win.** The site reads Notion and never writes to
it. Nothing (a script, a seed, an assistant) may write the code's words, or
the live site's, over words in Notion: Notion is the source, the code is only
the fallback. See [CLAUDE.md](../CLAUDE.md).

| The row | What the site shows |
|---|---|
| Ticked, with words | Those words |
| Unticked | The words in the code, which are what the site said before Notion. For a slot that can go (below), nothing: untick a line to take it off the page, unless another row for it is ticked. A Hidden unticked row is put away and says nothing |
| No row at all | The words in the code |
| Ticked, Text left empty | Nothing, for a slot that can go without leaving a gap (see below). Any other slot shows the words in the code |
| Two rows with the same Title | The first ticked one. `npm run notion:seed-copy` lists duplicates |
| A Page row's page tells the slot too | Whichever was edited last: the row, or the line in the page (see [A page's own row](#a-pages-own-row)) |

These slots can be emptied to remove a line:

- `intro.builds.1` to `intro.builds.5`: the "Denot builds:" list.
- `intro.card.2` to `intro.card.4`: the lines on the intro card after the
  first (the turn, then the lines that answer it; see
  [Words to edit with care](#words-to-edit-with-care)).
- `privacy.use.1` to `4` and `privacy.rights.1` to `5`: list items on the
  privacy page.
- `terms.responsibilities.1` to `5`: list items on the terms page.
- `xd.if.1` to `xd.if.3`: the "If..." lines in the home page's Builds section.
- On the Art page: each chapter's paragraphs (`art.section.*.body.*`), unless
  the chapter's Art row holds them ([Art](#art)).
- On the CV: the opening paragraphs (`cv.intro.*`), what she does
  (`cv.do.*`), a job's lines (`cv.job.*.summary.*`), and a job's client and a
  qualification's place. Emptying a job's title, a skill's area or a
  qualification's award leaves that one out.
- On the About page: her roles (`profile.role.*`) and a facet's paragraphs
  (`profile.facet.*.body.*`). Emptying a question leaves it out.
- On the home page: About's paragraphs (`about.body.1` to `about.body.8`).
  Merge two into one row and untick the other: the page closes up.

Headings, buttons, links, labels read by screen readers and metadata always
keep words. Emptying one of those shows the code's words instead of breaking
the page.

To try new words without losing the old ones, duplicate the row, untick the
original, and edit the copy: the ticked row is the one read.

## Find a slot

Titles are `area.name`, so rows sort into groups:

| Starts with | Where it shows |
|---|---|
| `meta.site.` | The whole site's title, description, keywords, author and share card |
| `meta.home.`, `meta.privacy.`, `meta.terms.`, `meta.field-notes.` | One page's title, description and share picture |
| `meta.about.`, `meta.cv.`, `meta.portfolio.`, `meta.art.`, `meta.links.` | The title and description of the pages about Megan: About, CV, Work, Art and Links. (About's description is `profile.description`, her one-sentence bio) |
| `jsonld.` | What search engines are told about Denot, Megan and Starboard Manifest, and the names in the trail above a search result (`jsonld.crumb.*`) |
| `profile.` | Who Megan is, on `/about` and everywhere else: `description` (her one-sentence bio), `tagline`, `jobTitle`, `role.1` to `4`, `knowsAbout` (a comma list), the four facets (`facet.1.role`, `.heading`, `.body.1`…, `.more`), the questions and answers (`question.1.q`, `.a`), and each profile's words (`social.linkedin.label`, `.handle`, `.note`) |
| `profile.ui.` | The About page's own headings, buttons, the label over her address in the box of ways to reach her (`facts.contact`), and the postscript that ends it (`ps.mark`, `ps.line`, `ps.link`) |
| `follow.` | The heading of the "Follow @maewills" block under a field note |
| `cv.` | The CV: `intro.1`…, `do.1`… (what she does), `range`, each job (`job.1.title`, `.organisation`, `.client`, `.from`, `.to`, `.summary.1`…), `earlier`, `skill.1.area` / `.detail`, `education.1.award` / `.school` / `.place`, `closing.*`, and its selected work (`work.1.name`, `.summary`) |
| `cv.ui.` | The CV's headings and buttons |
| `portfolio.` | The Work page: each theme (`theme.<theme>.title`, `.intro`), and the work outside Selected Work, on its plate and in its shorter case study at `/work/<work>` (`entry.<work>.name`, `.tagline`, `.kind`, `.role`, `.client`, `.summary`, `.did.1`…, `.outcome.1`…) |
| `portfolio.ui.` | The Work page's own headings and labels |
| `art.` | The Art page: `credit`, each drawing's `alt` and `caption`, each section's `title` and `body.1`…, and `picture.alt`, `{chapter}` and `{n}`: what a picture set in Notion shows when its row gives it no words ([Pictures of the work and the art](#pictures-of-the-work-and-the-art)). Her art elsewhere, the chapters `youtube` (Midori Note), `music` (Birdie Jung) and `etsy` (The Etsy shop): `link.youtube`, `link.bandcamp` and `link.etsy`, the words on each chapter's button, and `link.other`, `{site}`: the words on the button of a chapter added in Notion whose Link is anywhere else (its address in the row's Link, see [Links in a row](#links-in-a-row)), and `ui.newTab`, `{label}`: what a screen reader hears for it; `section.youtube.video`, the caption under the film in Midori Note's frame (the film itself in the row's Link), and `video.play`, `{title}` and `{provider}`: what a screen reader hears for its play button; `section.music.track.1`…, the caption under each of Birdie Jung's tracks (the track itself in the row's Link), `track.from`, the words under whose it is on each track's frame, `track.play`, `{title}`: what a screen reader hears for its play button, and `track.open`, `{title}`: for its link when Bandcamp could not be asked for its player. A chapter's own Art row holds its title, paragraphs, button, film and tracks over all of these ([Art](#art)) |
| `links.` | The link-in-bio page: each button's `label` and `note` (`links.item.1.label`), and its small labels (`links.ui.*`) |
| `nav.` | The top bar, its links, its name to a screen reader (`nav.label`, "Main"), the phone menu's button labels and its **Contents** heading (`nav.menu.contents`); `nav.skip` is the skip link, the first thing the keyboard reaches on every page ([accessibility.md](accessibility.md)); `nav.season.*` is the season picker (on a phone, `nav.season.turn` names its one glyph: "Season: {season}. Tap for {next}"), the Festive lightbulb in the corner (its label and its per-season tooltip) and the opening bookmark ([seasons.md](seasons.md)) |
| `hero.` | The first screen |
| `intro.` | The intro section and its card |
| `work.` | The Selected Work heading |
| `book.` | The Selected Work book: its page labels, buttons, hints and screen-reader labels |
| `book.project.<project>.` | Each project, in the book and in its case study: `name`, `tagline`, `hook`, `description`, `year`, `role`, `problem`, `approach`, `decision.1`…, `proof.figure`, `proof.caption`, `outcome.1`…, `note.1`… (field notes), `next`, `shotCaption`, `stack.1`…, `site` (what the link to the live work calls it, after "Visit"), and `shot.desktop` / `shot.phone` (what each screenshot shows, for people who can't see it, whether the code's file or a picture set in Notion) |
| `study.` | A case study's own words: its headings, the labels beside Kind, Year, Role and Built with, and its buttons |
| `meta.work.` | The title and description of every `/work/<project>` page |
| `about.` | The About section, paragraph by paragraph, and the library card that closes it (its title and the pocket's label) |
| `xd.` | The Experience Design slider: `xd.before.1` to `6` are the six big words behind it |
| `footer.` | The footer's links (also listed on the About section's library card), pencilled sigil, stack line, copyright and legal links |
| `ex.` | The old-library-book marks: the bookplate seal's two lines, the three lines of the Lending Section stamp, and the name and note pencilled inside the cover |
| `cookie.` | The cookie banner, its pocket's label, and the "Cookie settings" link |
| `legal.` | Words the privacy and terms pages share: "Back to Home", "Last updated:", "Email:" |
| `privacy.`, `terms.` | The two pages, heading by heading and paragraph by paragraph |
| `field-notes.` | Field Notes' own words: the intro, the empty state, labels, and `field-notes.blocks.*`, the words the note renderer adds (Copy, Contents, Play video…) |

## Blanks in curly brackets

Some slots have blanks the site fills in, such as `{count}` and `{title}`.
Keep the blank, spelled exactly, wherever you want the value to go. Move it,
or reword around it, freely.

| Slot | Blanks |
|---|---|
| `meta.field-notes.note.title` | `{title}`: the note's title |
| `meta.field-notes.tag.title`, `meta.field-notes.tag.description`, `field-notes.tag.shelf` | `{tag}` |
| `field-notes.tag.count.one`, `.other` | `{count}`, `{tag}` |
| `field-notes.tags.count.one`, `.other` | `{count}` |
| `field-notes.note.minutes` | `{minutes}` |
| `field-notes.blocks.video`, `.playNote`, `.watchOn` | `{provider}`: YouTube or Vimeo |
| `book.plate`, `study.kicker` | `{n}`, `{count}`: "Page II of VI". They arrive as roman numerals |
| `book.position` | `{name}`, `{n}`, `{count}`: what a screen reader hears as a page turns |
| `book.figure` | `{n}`, `{name}`, `{caption}`: the caption is the project's `shotCaption` |
| `book.figure.soon` | `{n}`, `{name}`: the caption under a project that has no screenshots yet |
| `book.visit`, `book.visit.label`, `study.visit`, `study.visit.label` | `{site}`: the project's `site`, such as "starboardmanifest.com" |
| `study.nextStudy` | `{name}`: a project's name |
| `meta.work.title`, `meta.work.description` | `{name}`, `{hook}`: the work's name and hook (a Selected Work study's hook, or another piece of work's tagline); `{sentence}`: the hook ended with a full stop, for words after it |
| `meta.work.client.title` | `{kind}`: the kind of client work ("Learning programme"), its page title in place of a name, so no title names a client |
| `study.entry.kicker` | `{chapter}`: the Work page chapter a piece of work is filed under |
| `privacy.cookies.posthog` | `{cookie}`: the cookie's name, set in code type |
| `privacy.cookies.ga` | `{cookie}`, `{cookie2}` |
| `privacy.cookies.choice` | `{button}`: the "Cookie settings" button, whose words are `cookie.settings` |
| `xd.handle.value` | `{page}`, `{world}`: how much of the home slider is page and how much the world beneath, as percents that add to 100. A screen reader hears it as the edge moves: "70% page, 30% world beneath" |

`.one` and `.other` are the singular and plural forms: "1 note", "3 notes".

## Share pictures

A share picture is what a link to denot.app shows in a message, on LinkedIn
or on X. To set one, put a picture in the **Image** property of these rows:

| Row | Used for |
|---|---|
| `meta.site.image` | Every page without its own |
| `meta.home.image` | The home page |
| `meta.about.image`, `meta.cv.image`, `meta.portfolio.image`, `meta.art.image`, `meta.links.image`, `meta.support.image` | Those pages |
| `meta.privacy.image`, `meta.terms.image` | Those pages |
| `meta.field-notes.image` | Field Notes and its tag pages, and a note with no cover. A note shares its own cover |

- **Size.** Use 1200 × 630 pixels, as a JPG or PNG, under 5 MB. It is sent as
  it is, not resized, because some apps won't show WebP.
- **Alt text.** The row's **Text** describes the picture for people who can't
  see it.

With no picture in any of these rows, a link shares a card drawn from her
name and roles (`/opengraph-image`), and a Field Note with no cover a card
drawn from its title, byline and date (`/field-notes/<slug>/share-card`).
Both are drawn from Site Copy and the note's row, so they follow Notion.

Share previews are cached by each app. LinkedIn's
[Post Inspector](https://www.linkedin.com/post-inspector/) and
Facebook's Sharing Debugger fetch a fresh one.

## Links in a row

A few slots hold an address as well as words. The address goes in the row's
**Link** property; **Text** is still the words.

| Row | Text | Link |
|---|---|---|
| `support.way.kofi` | "Ko-fi" | `https://ko-fi.com/<you>` |
| `support.way.githubsponsors` | "GitHub Sponsors" | `https://github.com/sponsors/<you>` |
| `support.involved.deadgoodclub` | "Become a member, or donate" | Optional: moves the button from `https://deadgoodclub.com/memberships` |
| `support.involved.mobilefreemondays` | "Take the pledge" | Optional: moves the button from `https://www.mobilefreemondays.com/pledge` |
| `art.link.youtube` | "Watch on YouTube" | Optional: moves Midori Note's button from `https://www.youtube.com/@hiraesu.cafe.dreamwave`, on YouTube only (`youtube.com` or `youtu.be`) |
| `art.link.bandcamp` | "Listen on Bandcamp" | Optional: moves Birdie Jung's button from `https://jungrdryas.bandcamp.com`, on Bandcamp only (`bandcamp.com` or an artist's own `<name>.bandcamp.com`). An artist's address always lands on their home page: a Link to one of their tracks or albums goes to `https://<name>.bandcamp.com` |
| `art.link.etsy` | "Shop on Etsy" | Optional: moves The Etsy shop's button from `https://www.etsy.com/shop/ilfuoco`, on Etsy only (`etsy.com` or a shop's own `<name>.etsy.com`) |
| `art.section.youtube.video` | "Serendipity Stream", the film's caption | Optional: changes the film in Midori Note's frame from `https://www.youtube.com/watch?v=UqOwXgdIz-o` to another YouTube or Vimeo film |
| `art.section.music.track.1`, `.track.2`… | "1015 Con Science", "Tonight’s a drum": each track's caption | Optional: changes the track in that frame of Birdie Jung's to another track on Bandcamp (`https://<artist>.bandcamp.com/track/<name>`). Her Art row's page gives the whole list instead, when it links to any track |

The four `art.` rows are the fallback: the chapter's own Art row holds the
same in one place (its **Link**, its Text's `Link:` line and a film on its
page, [Art](#art)), and what it holds wins.

Each tipping button shows on [/sponsor](https://denot.app/sponsor) once its
Link is set, in the order above; with none set, the page offers sponsorship
alone. An address that is not `https`, or not on that service's own site, is
ignored, so a slip never sends a supporter somewhere else.

- **Ko-fi's Link** also makes Ko-fi's button open Ko-fi's own panel for
  giving in a popup over the page (`src/components/KofiPopup.tsx`): its
  name for screen readers is `support.ui.kofi.title`, its Close button
  `support.ui.kofi.close`. Nothing loads from Ko-fi until a visitor presses
  the button; pressed with Cmd or Ctrl, it opens Ko-fi in a new tab.
  (`support.ui.kofi.open` and `.note`, the words of the panel that once
  opened inline, are no longer used.)
- **GitHub Sponsors' Link** is also where "Sponsor REPO THEM" on the
  Sponsor page and "Sponsor this project" on its case study go. Without a
  good Link they go to `https://github.com/sponsors/maewills`
  (`GITHUB_SPONSORS`), so they always work. No button opens an email.
- **Get involved** (`support.involved.*`): The Dead Good Club and Mobile
  Free Mondays, on the Sponsor page and on their case studies. Their pages
  are in the code (`INVOLVED` in `src/lib/site/sponsor.ts`); a Link moves
  one, on the project's own site only.
- **Her art elsewhere** (`art.link.*`): her YouTube channel, Midori Note,
  her music as Birdie Jung, on Bandcamp, and her Etsy shop, each a chapter
  of the Art page (V, VI and VII) with a button
  under its paragraphs, given as the page's `relatedLink` in its structured
  data and listed in `llms.txt`. Their addresses are in the code
  (`ELSEWHERE` in `src/lib/site/art.ts`); a Link moves one, on that site
  only: the chapter's Art row's Link first, then this row's. YouTube's share
  tag (`?si=…`, on a link copied from its Share button) is left off.
  Bandcamp's button always lands on the artist's home page: a Link to one
  of her tracks or albums goes to `https://<artist>.bandcamp.com`, since
  her tracks hang in frames of their own.
- **Midori Note's film** (`art.section.youtube.video`): it hangs in the
  chapter's frame, its still (`public/art/serendipity-stream.jpg`) and a
  play button until pressed; nothing loads from YouTube until then, and
  then it plays in the frame from YouTube's privacy-enhanced player
  (`youtube-nocookie.com`). A Link with another film's address, YouTube or
  Vimeo (`youtu.be/…`, `youtube.com/watch?v=…`, `vimeo.com/…`), plays that
  one instead, on the frame's paper until pressed, since its still would be
  YouTube's. Anything else in the Link is ignored. A film on the chapter's
  Art row's page wins over this row ([Art](#art)), and pictures set on that
  row (Slug `youtube`) take the film's place.
- **Birdie Jung's tracks** (`art.section.music.track.<n>`): each hangs in
  a carved frame of its own, side by side on a wide screen, the next woods
  on the wall after the film's. Each shows the track's cover with a play
  button, whose it is and "Plays from Bandcamp" (`art.track.from`) until
  pressed (a screen reader hears what the button does, `art.track.play`,
  then those words); nothing loads from Bandcamp in the visitor's browser until then,
  and then Bandcamp's own player plays in the same frame. Bandcamp's player
  needs the track's number, which only the track's page says, so the site
  reads that page itself, on the server, at most once a day, and passes
  the cover on through its own media route
  (`src/lib/content/bandcamp-tracks.ts`). Nothing is looked up by hand: a
  track put in Notion plays as soon as the page is next drawn. While
  Bandcamp cannot be asked, the frame is a card with the track's name that
  opens it on Bandcamp in a new tab. The easiest place for the tracks is
  her Art row's page (Slug `music`): a line that is nothing but a link to a
  track (pasted as a link or a mention, or as a bookmark) hangs that track,
  in the page's order, and those are the whole list; its link's words are
  the caption, less a closing ", by Birdie Jung" when the chapter's title
  is her name, and a link with no words of its own is named by Bandcamp.
  A Site Copy row's Link moves one track instead, and its Text renames it.
  A Link to anything but a track (an album, another site) is ignored.
  Pictures set on the Art row take the tracks' place.
- **A track's lyrics** (`art.track.lyrics`, "Lyrics"): a sung track's words
  are its captions for people who cannot hear it (WCAG 1.2.1), so when its
  page on Bandcamp has lyrics, the site reads them with the track number
  and shows them under its frame behind a "Lyrics" button that opens them,
  a verse to a paragraph. To add or change them, edit the track's lyrics on
  Bandcamp; they show from the next day's read. An instrumental, with
  none, shows no button. The button's words are this slot.

## What stays in the code

The words are Notion's. The shape of the page stays in code, so an edit can
never break the layout:

- where links go, including each project's link to its live site
  (`site.url` in `src/lib/site/projects.ts`);
- which words are bold, and the `<code>` around cookie names;
- the ornaments around words, such as ✦, ◆, ← and →;
- capital letters the design applies (some labels are set in capitals
  whatever you type);
- the dates and order of things, except the case studies' order: the
  **Order** of each **Kind** = Work row sets which are in the Selected Work
  book and where ([README](../README.md#selected-work-the-book-on-the-homepage)).

Each piece of words is its own slot. On the privacy page, for example, the bold
"Log Data:" (`privacy.collect.logData.label`) and the sentence after it
(`privacy.collect.logData`) are two rows.

## Words to edit with care

A few places were designed around their words. Change them, then look at the
page on a phone and on a wide screen:

- **`hero.title`** is animated letter by letter. A much longer word may wrap.
- **`xd.before.1` to `6`** are sized to fill the slider exactly.
- **The home Intro's card (`intro.card.1` to `4`)** is set as a pencil edit.
  Words in quotation marks in `intro.card.1` (`"build the thing."`) are
  struck through in pencil; with none, nothing is struck. `intro.card.2` is
  the turn: set large in italic and underlined in pencil from its first
  "the", "a" or "an" to its end (the whole line when it has none), so keep
  it short, one line on a wide screen. `intro.card.3` and `4` answer it in
  smaller words under it. Emptying `intro.card.2` leaves the card with no
  turn (src/components/home/pencil-edit.ts).
- **The book (`book.`, `book.project.`)** has fixed-size pages. On the book's
  pages a project shows its `name`, `tagline`, `year`, `role`, `hook`,
  `problem`, `proof.*` and `shotCaption`. Keep `name` under about 20
  characters and `problem` under about 300, or they can run past the page.
  Everything else shows only in the case study, which grows to fit. The
  proof is the book's alone: the case study leaves it out.
- **Link words feed analytics.** The "Say hello!" and "Portfolio" links are
  counted in PostHog and GA4 under their words (`hero.cta.hello`,
  `hero.cta.portfolio`, `footer.links.*`). Renaming one starts a new label in
  the reports from that day.
- **`meta.site.keywords`, `jsonld.person.alternateNames` and
  `profile.knowsAbout`** are lists:
  separate items with commas.
- **`meta.site.author` is Megan's name everywhere**: the About page's
  heading, the CV, the link-in-bio page, the share card and what search
  engines are told. Search engines recognise a person from a name written
  the same way in many places, so change it only if the name changes, and
  then on GitHub, LinkedIn, Threads and Bluesky too ([docs/seo.md](seo.md)).
- **`profile.description`** is the one sentence search results and AI
  assistants quote. Keep it one sentence, in the third person, starting with
  her full name.
- **Client work (`portfolio.entry.google-retail-training.*`,
  `…waymo-learning-journeys.*`, `…learn-chromebook.*`, and the CV's jobs)
  carries no figures**: no percentages, scores, head-counts or reach. The
  site's tests check the code's words; they cannot check Notion's, so keep
  to it there too.
- **Only `hello@denot.app`** belongs in any slot. Never a personal address
  or a phone number.
- **`terms.updated` and `privacy.updated`** are the dates the pages say they
  were last updated. Change them when you change the page.

## Seeding the database

`npm run notion:seed-copy` adds a row for every slot that has none, with the
code's words, ticked. It never changes or deletes a row that exists: those are
your words. A slot a Work or Art row fills (its fields or its page:
[A piece of work's own row](#a-piece-of-works-own-row), [Art](#art)) is never
given a row: that row is the one place for those words. That holds for a
chapter whose Art row is unticked too: its words wait in its row. It also reports:

- rows whose words differ from the code's (edited in Notion);
- unticked rows;
- share pictures that are set;
- rows whose Title names no slot (a typo, or a slot the site no longer has);
- slots with more than one row;
- Site Copy rows on a slot a Work or Art row fills: the site shows that row's
  words, so these show nowhere and can be deleted.

```bash
NOTION_SEED_TOKEN=ntn_… NOTION_DATABASE_ID=… npm run notion:seed-copy -- --dry-run
```

```bash
NOTION_SEED_TOKEN=ntn_… NOTION_DATABASE_ID=… npm run notion:seed-copy
```

Adding rows needs an integration with **Insert content**. The site's own
integration (`NOTION_TOKEN`) only needs **Read content**, so keep a separate
token for seeding and leave the site's read-only. Without `NOTION_SEED_TOKEN`
the script uses `NOTION_TOKEN`.

Run it after a code change adds slots. Until then a new slot shows its words
from the code, so nothing is missing in the meantime.

## Adding a slot (for developers)

1. Add the key and today's words to `WRITTEN` in
   [`src/lib/copy/site-copy.ts`](../src/lib/copy/site-copy.ts).
   - The book's projects come from `src/lib/site/projects.ts`
     (`src/lib/copy/projects.ts`). A new project there gets its slots by
     itself; its pictures (`illustration`, `shots`) and its place in the
     order stay in the data file.
   - For a slot that may be emptied, add it to `HIDEABLE` too.
2. Draw it with `t("the.key")`.
   - A client component receives its words as a `words` prop, which the
     server page resolves with `resolveCopy(copy, prefixes)`. The prefixes
     for each part of the site are in `src/lib/copy/surfaces.ts`.
   - `makeT(words)` gives `t`. It throws in development when a component asks
     for a slot it wasn't handed.
3. Run `npm test`. These tests hold the rule:
   - `src/lib/copy/every-word.test.ts` reads every file a page loads. It fails
     on words written straight into JSX, on reader-facing attributes (`alt`,
     `aria-label`, `title`…), and on metadata strings. It also fails on a slot
     key that isn't in the registry, and on a registry entry nothing uses.
4. Deploy, then run `npm run notion:seed-copy` to add the row.

Keys are typed, so a misspelt `t("hero.titel")` does not compile.

Strings written next to a slot, such as `✦ {t("work.label")} ✦`, are written
as one template string, `` {`✦ ${t("work.label")} ✦`} ``. That keeps them one
text node, as they were before the words moved to Notion, so the browser lays
them out to the pixel as before.

## Where the code is

| Path | What it does |
|---|---|
| `src/lib/copy/site-copy.ts` | Every slot and its words from the code: the fallback, and what seeding writes |
| `src/lib/copy/slots.ts` | The rules: `copyText`, `resolveCopy` (server) |
| `src/lib/copy/words.ts` | `makeT`, `fillIn`: reading final words in a component (no registry, so the browser never downloads it) |
| `src/lib/copy/nodes.tsx` | `fillNodes`: blanks filled with elements (`{button}`, `{cookie}`) |
| `src/lib/seo/metadata.ts` | Titles, share cards, share pictures and JSON-LD from slots |
| `src/lib/copy/surfaces.ts` | Which slots each part of the site is handed |
| `src/lib/copy/seed.ts`, `scripts/notion-seed-copy.ts` | Seeding and the report |
| `src/lib/pages/held-slots.ts` | Which slots a Work or Art row fills (`heldSlots`), so seeding gives none a Site Copy row |
| `src/lib/content/store.ts` | One cached Notion query for everything: notes, people, copy (with the Work rows', Page rows' and Art rows' words laid over it), pictures |
| `src/lib/notion/rows.ts` | Reading Site Copy rows (`readContent`): Text into `copy`, Image into `pictures`, Link into `links`; Work and Art rows' Desktop Image and Mobile Image into `workPictures` and `artPictures`; Work rows' words into `workWords`; Art rows' Title, Description, Link and Text's `Link:` line into `artWords`; each Page row by its Slug into `pageRows` |
| `src/lib/pages/art-body.ts`, `src/lib/pages/art-words.ts` | Reading an Art row's page as its chapter's paragraphs, each a link where it is one, its film and, in Birdie Jung's, its tracks (`readArtPage`); laying the row's words over the chapter's slots (`artCopy`, `artTrackSlots`), its button's address, its film and its linked paragraphs over the Site Copy rows' Links (`artLinks`), and which slots it holds whole (`artHeld`) |
| `src/lib/media/bandcamp.ts`, `src/lib/content/bandcamp-tracks.ts`, `src/components/art/ArtTrack.tsx` | Knowing a track on Bandcamp and reading its page for its number, name and cover; fetching that page on the server, kept a day, and the cover passed through the media route; the track in its frame, its player loaded only when pressed |
| `src/lib/pages/body-blocks.ts` | The blocks a Page or Work row's body is read in (a heading, a line, its words and its opening bold) and a page's words are written as |
| `src/lib/pages/page-body.ts` | Reading a Page row's page into its page's slots (`readPageBody`, `pageWords`), and writing a page's words as a body (`pageBodyBlocks`, `npm run notion:page-body`) |
| `src/lib/pages/page-cv.ts`, `page-about.ts`, `page-links.ts`, `page-own.ts` | The CV, About and Links pages' own readers and writers, and what they share; `outlined-pages.ts` and `page-outline.ts` declare and read the rest, and `page-lines.ts` holds what both kinds share (the body's lines and sections, the words a body fills, and the helpers that name a part and match its entries). Both kinds stay: the outline says what a page holds as data, and a page whose body needs more than its pieces (the CV's dates, its Earlier entry and its closing, About's opening fields and profile handles, Links' buttons by name) keeps a reader of its own. The two sort a body's headings with one matcher (`matchByName`, `page-lines.ts`) by different rules (a heading neither knows, a part written twice, a divider, a bold label), each rule an option of the matcher's where it is a matching rule, which `page-own.ts` lists, as [How the page is read](#how-the-page-is-read) says for a divider |
| `src/lib/pages/field-lines.ts` | Every page's labelled lines, read and written one way: `Label: value`, a bold label, "Area: detail", and a page's own fields from one table (`fieldSet`), so a line is written with a label it is read back by |
| `src/lib/pages/page-words.ts` | The Page rows' words laid over their page's slots |
| `src/lib/content/work-pictures.ts`, `src/lib/site/shots.ts` | Which picture fills each frame of the work: the Work row's, a shot slot's, or the code's file |
| `src/lib/pages/work-words.ts`, `src/lib/site/web-address.ts` | The Work rows' words laid over their work's slots, the chapter a Theme files it under, and where its link goes |
| `src/lib/content/art-pictures.ts`, `src/lib/media/measured-size.ts` | The Art page's pictures from Notion, each with its size read from the file |
| `src/lib/notion/dashes.ts` | Takes em dashes out of Site Copy rows' words (never a note's or a bio) |
| `src/lib/no-em-dash.test.ts` | Fails if an em dash is written anywhere in the repo |
| `src/lib/content/revalidate.ts` | Webhooks clear the copy and redraw every page |

Tests:

- `src/lib/copy/*.test.ts*` cover the rules, the registry, the every-word scan,
  metadata, the legal pages and seeding (against the stand-in Notion).
- `e2e/site-copy.spec.ts` runs a production build against the stand-in, which
  holds a row for every slot plus a few edits. It checks that edited words
  show, that unticked rows are ignored, that blank rows hide list items, and
  that share pictures reach `og:image` and are served.
  `e2e/notion-pages.spec.ts` checks the Page rows' bodies, that a Site Copy
  row edited after a body's line wins over it, and that an unticked line that
  can go comes off the home page.

When the words moved to Notion, the site was compared to the version before
on `/`, `/privacy`, `/terms` and the merge game (then at `/merge`, since
moved to a repo of its own). Two builds were checked: one with
Notion off, and one reading every slot from the stand-in.

| What was compared | How | Result |
|---|---|---|
| Screenshots | 375, 768, 1024 and 1440 px | Identical |
| Visible text | Every page | Identical |
| Attributes (`alt`, `aria-label`…) | Every page | Identical |
| Text nodes | Every page | Identical |
| `<head>` | Every page | Identical except one fix: `/privacy` and `/terms` now name themselves as canonical instead of the home page |
| States reached by clicking | Case-study window, reopened cookie banner, phone menu, merge game in play | Identical |

## Adding work or a chapter from Notion

A new piece of work, or a new chapter of the Art page, needs no code. Add a
row to the **🎃 Denot content** database, give it a **Title**, set its
**Kind**, and tick **Published**: it is on the site within a minute or so.
Untick Published (or tick **Hidden**) and it is a draft again, shown nowhere.

**Slug** is the row's address (`tide-tables` is `/work/tide-tables`):
lower-case letters, digits and hyphens. Leave it empty and the Title makes
one ("Tide Tables" is `tide-tables`). Keep it once the row is live: changing
it moves the page. A Slug the code already has (`starboard`, `dance`) is
that work's or chapter's own row instead, as the next sections describe.

**Kind = Work** adds a plate to the Work page and a case study at
`/work/<slug>`, in the sitemap, the page's structured data and `llms.txt`:

| The row | Shows as |
|---|---|
| **Title**, **Work Type**, **Description** | Its name, its kind and its line |
| **Role**, **Client** | The facts on its card (each left out when empty) |
| **Theme** | The chapter of the Work page it is under, by the chapter's name; with none, the first |
| **Link** | Its "Visit" link; a `Link:` line in **Text** is that link's words, else the address's host |
| **Desktop Image**, **Mobile Image** | Its pictures, in the computer and phone frames; **Text**'s `Alt:` lines describe them, and a `Credit:` line says whose they are |
| The row's page | Its story: the opening paragraphs, then the lists under the headings **What I did** and **What came of it** (or **Outcomes**) |

A part the row leaves empty is left out, never filled in. Until it has a
picture its plate shows one of the site's drawings. It is not one of the
book's Selected Work, which stays the code's.

**Kind = Art** adds a chapter to the Art page, after the chapters the code
has, in the rows' **Order**:

| The row | Shows as |
|---|---|
| **Title** | The chapter's title |
| **Description** | Its opening paragraph |
| The row's page | The paragraphs after it; one that is a single link, as a track's name linked to the track, is a link on the page |
| **Desktop Image**, **Mobile Image**, **Text** | Its pictures and their words, in the chapter's frame; until it has one, a drawn easel |
| **Link** | A button under its words, in a new tab (https only): on YouTube, Bandcamp or Etsy it takes that place's mark and words, anywhere else it says "Visit <site>" (`art.link.other`) |
| A `Link:` line in **Text** | That button's words, wherever it goes |

A new row has no Site Copy slots: its words are in the row alone, and
seeding adds none for it (`src/lib/pages/new-rows.ts`).

## A piece of work's own row

Each piece of work has a row of its own in the **🎃 Denot content** database:
**Kind** = Work, its **Slug** the work's id (`starboard`,
`google-retail-training`). Its fields under **Work and art** are the work's
words on the site, wherever it shows: the book, its case study, its plate on
the Work page, the About page, share cards, structured data and `llms.txt`.

| Field | A case study's slot | Other work's slot |
|---|---|---|
| **Title** | `book.project.<id>.name` | `portfolio.entry.<slug>.name` |
| **Work Type** | `book.project.<id>.tagline` | `portfolio.entry.<slug>.kind` |
| **Description** | `book.project.<id>.hook` | `portfolio.entry.<slug>.tagline` |
| **Year** | `book.project.<id>.year` | (not shown) |
| **Role** | `book.project.<id>.role` | `portfolio.entry.<slug>.role` |
| **Client** | (not shown) | `portfolio.entry.<slug>.client`, for client work |
| **Link** | `book.project.<id>.url` | `portfolio.entry.<slug>.url`, for work that links out |

A filled field wins over the slot's own Site Copy row, which wins over the
code's words, as for the pictures. An empty field leaves the slot as it was,
so the row can't blank anything. A row is read when **Published** is ticked
and **Hidden** is not, and changes show within a minute, with no deploy.

**Link** is the live work's address, `https://` or `http://` only, for work
that has a "Visit …" link (client work behind a log-in has none). Moved to
another site, the link is named by the new host (`zombieday.example`) unless
the row's Text names it (its `Link:` line, below) or its `.site` Site Copy row
has been reworded.

**Text** holds the words of the work's pictures and its link, written as an
Art row's pictures are:

```
the home screen on web and phone
Alt: Starboard Manifest: the home page, headed "Your vision board, replayed daily"

Alt: Starboard Manifest: the home page on a phone

Credit: Images: Google
Link: starboardmanifest.com
```

| In Text | Shows as | A case study's slot | Other work's slot |
|---|---|---|---|
| The first paragraph's `Alt:` line | What the computer's picture shows, for people who can't see it | `book.project.<id>.shot.desktop` | `portfolio.entry.<slug>.shot.desktop` |
| The second paragraph's `Alt:` line | The same for the phone's picture | `book.project.<id>.shot.phone` | `portfolio.entry.<slug>.shot.phone` |
| The first paragraph's other words | The caption under a case study's pictures | `book.project.<id>.shotCaption` | (not shown) |
| A line starting `Credit:` | Whose pictures they are | (not shown) | `portfolio.entry.<slug>.credit`, for work the code credits |
| A line starting `Link:` | What the "Visit …" link calls the live work | `book.project.<id>.site` | `portfolio.entry.<slug>.site`, for work that links out |

A blank line (Shift+Enter twice) parts the paragraphs. `Credit:` and `Link:`
lines can stand anywhere. To describe the phone's picture alone, open with a
bare `Alt:`. On a phone the visit button keeps to the screen: a
long address breaks before a dot (`oracle` then `.starboardmanifest.com`),
never at a hyphen, and the arrow stays with the last word. A name
(`Link: Sea-Buddies`) or a few words sit on one line. As with the fields, what Text says wins over the slot's Site
Copy row and the code, what it leaves out stays as they have it, and seeding
adds no Site Copy row for a slot it fills.

**Theme** files the work under that chapter of the Work page, and of
`llms.txt`, by the chapter's name in the code (Zero-to-one products) or as its
`portfolio.theme.<id>.title` row renames it (Indie builds). A Theme that
names no chapter leaves the work where the code files it.

**Order** puts a case study in the book
([README](../README.md#selected-work-the-book-on-the-homepage)); **Desktop
Image** and **Mobile Image** are its pictures (below). Every piece of work
has a case study at `/work/<slug>`, so the site does not read **Case
Study**: it is ticked on every Work row as a record. A Selected Work study's
story and shape are in `src/lib/site/projects.ts`; the rest of the work is told
by its Site Copy slots, shorter (`EntryStudyContent`).

### The row's page: the work's story

The Work row's page itself tells the work's story, written as the case study
reads: the opening paragraphs, then a heading for each part. The site knows
these headings, whatever their level or case (`src/lib/pages/work-body.ts`):

| Heading | A case study's slot | Other work's slot |
|---|---|---|
| (the words before the first heading) | `book.project.<id>.description` | `portfolio.entry.<slug>.summary` |
| The problem | `.problem` | (not shown) |
| What I did (or Approach) | `.approach` | `.did.1`, `.did.2`… |
| Decisions | `.decision.1`… | (not shown) |
| The proof | `.proof.figure` (its bold opening words) and `.proof.caption`, shown in the book only, never on the case study's own page | (not shown) |
| What came of it (or Outcomes) | `.outcome.1`… | `.outcome.1`… |
| Field notes | `.note.1`… | (not shown) |
| What's next (or What I'd do next) | `.next` | (not shown) |
| Built with (or Stack) | `.stack.1`… | (not shown) |

Each paragraph or list item under a heading is one line: one item of a list,
or one paragraph of a paragraph slot. A list is exactly what the page has,
longer or shorter than the code's. A heading the site does not know keeps its
words off the site; a part with no heading stays as the row and the code have
it. Text is plain, with no em dashes.

The page wins over the row's fields, which win over the slots' own Site Copy
rows, which win over the code (`src/lib/pages/work-words.ts`). Edits show
within a minute, with no deploy.

## A page's own row

Nine pages can each have a row of their own in the **🎃 Denot content**
database: **Kind** = Page, its **Slug** the page's. They are the CV (`cv`),
the About page (`about`), the Links page (`links`), Sponsor (`sponsor`),
Privacy (`privacy`), Terms (`terms`), Art (`art`), Work (`work`) and the home
page (`home`). The row's page itself holds the page's words, written as a
document that reads as the page does. Edit the document and the page says the
new words within a minute, with no deploy.

**The newest edit wins, line by line.** Where the row's page and a slot's
own Site Copy row both say something, the site shows whichever was edited
last: Notion's edit time on the Site Copy row, against the edit time of the
block (paragraph, bullet, heading) the line was read from
(`src/lib/pages/page-words.ts`). So editing a line in either place shows,
whichever you used last, and a page written for you from the site's words
never hides an edit you make to a Site Copy row afterwards. Unticking a
line's row (one that can go) counts as an edit too: it takes the line off,
unless the page's line is edited after. Where either time is unknown, or
both are the same minute, the page wins. The code's words come last. A row
is read when **Published** is ticked and **Hidden** is not; its other fields
are not read.

This is unlike a Work row, whose page always wins over its fields and its
Site Copy rows (above): a Work row's page is the story of that work, told
once. A Page row's page holds many of the site's lines, so it gives way line
by line to whatever you edited last.

A list the page gives whole (below) counts from its newest item: a row for an
item past the page's last, edited after that, shows; any other is blanked.
The rows speak alone for any part the page leaves out, or for the whole page
if the row is unticked.

### How the page is read

The same rules hold on every page (`src/lib/pages/page-body.ts`):

- **A Heading 1 or 2 starts a part of the page.** The site knows the part by
  its name, in any case, with or without a colon at the end: the name the
  page gives that part (its heading's slot, such as `cv.ui.heading.what`, as
  the code words it or as its Site Copy row rewords it), or one of the other
  names in the tables below.
- **A Heading 3 starts an entry** in that part: a job, a qualification, a
  facet, a question, a drawing.
- **A line `Label: value` gives a field**, such as `Dates: 2021 to 2026` or
  `Last updated: 28 November 2026`. Labels are read in any case. On the
  six pages after Links below, a label in bold works too, with or without its
  colon: **Last updated** 28 November 2026.
- **A divider closes the page.** On Sponsor, Privacy and Terms, the words
  after a divider are the page's closing words. On the other pages, the CV
  included, a divider is only a line across the page and changes nothing:
  the words after it belong to the part (and the entry) above it. The CV's
  closing is the last heading it does not know, never a divider.
- **Every other paragraph, list item or quote is a line.** Bullets and
  numbers count the same, except where a part below says otherwise.

**What a heading does depends on the page.** On Sponsor, Privacy, Terms, Art
and Work, a section's heading is its title: write a new heading and the page
shows it. On the CV, the About page and the home page, the heading only names
the part, and the page keeps its own heading: to reword it, edit its Site
Copy row. Either way a heading is known by its name. On Sponsor, Privacy,
Terms, Art, Work and the home page, a heading whose name matches no part is
taken for the part at its own place on the page, unless that one is named
elsewhere in the body, so renaming a section where it stands works (the Work
page's **P.S.** is the one part never taken by its place: it is known by its
name alone, so a heading of yours after the themes stays yours). Keep the
sections in the page's order when you rename one. On the CV, About and Links,
a heading whose name matches no part is left off the page (the CV's last one
is its closing), and a part written under two of its names is read as one.

Text is plain: italics and links are not kept, bold only where it marks a
label (below), and em dashes are taken out, as in Site Copy. Placeholders in
curly brackets, such as `{name}` or `{button}`, are kept as written: the page
fills them in. The page's own buttons and labels are never in the page body:
they stay Site Copy rows. So do eyebrow labels (`support.ui.label`,
`intro.label`, `xd.kicker`…), the titles at the top of a page (`privacy.title`,
`support.ui.title`, `art.ui.title`, `portfolio.ui.title`), link and button
words, the alt text of the site's own pictures, `legal.*`, and decorations
(`xd.before.*`, `ex.*`, `about.card.*`).

**A bold label.** On Privacy, a line that opens with words in bold is one of
the labelled items, such as **Log Data:** When you visit... The bold words
become the label the page shows, as written, colon and all; the rest is the
item's words. Each is matched to the page's by its label's name, so moving
one keeps its words with it; a bold label that matches none is taken for the
item at its own place. Without bold, a line that opens with the page's own
label (`Log Data:`, with its colon) is that item too, and keeps the label.

**Leaving something out changes nothing.** A part the body leaves out, or a
field an entry leaves out, keeps the words its Site Copy row and the code give
it, so a body can never blank a page by omission. Words under a heading the
page does not know are not shown, so a part called "Notes" holds notes to
yourself (on the CV, keep it above the closing: see below).

**A list of words is the body's whole.** These are exactly what the body
has, in its order, longer or shorter than the code's: the CV's opening
paragraphs, what she does, each job's lines, her jobs, skills and
qualifications; her roles, each facet's paragraphs and the questions on the
About page; the lists on Privacy and Terms; each Art chapter's paragraphs.
On the home page the design has a fixed number of places: "Denot builds:"
takes up to five items and the "If..." lines up to three, so items past
those are not shown, and fewer leave the rest out.

**An entry that links somewhere keeps its link.** The CV's selected work
(each links to its case study), the four facets and her profiles on the
About page, and the Links page's buttons stay where the page has them, each
with its own link. Each entry in the body is matched to the page's by its
name, in any case, as the code or its Site Copy row has it, so moving one in
the document, or leaving one out, never puts its words on another's link. An
entry whose name matches none is taken for the one at its own place in the
list (renamed where it stands), unless that one is named elsewhere in the
body; otherwise, and past the page's last, it is not shown. Entries the body
leaves out keep their words. Adding or removing one of these takes a change
to the code, which holds where each links.

In the examples, `##` is a Heading 2, `###` a Heading 3, `-` a bullet,
`**words**` bold, `---` a divider and `>` a quote block.

### The CV (`cv`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading), and **Profile** (or Intro, Introduction, About me) | The opening paragraphs | `cv.intro.1`… |
| **What I do** (or What I can do, Services) | List items: what she does, one each. A paragraph: the line under them | `cv.do.1`…, `cv.range` |
| **Selected work** (or Work, Projects) | A Heading 3 for each piece of work, its name; the paragraph under it, its summary. Matched by name | `cv.work.<n>.name`, `.summary` |
| **Experience** (or Work experience, Career, Employment) | A Heading 3 for each job, its title, then `Organisation:`, `Client:` and `Dates:` lines and the job's own lines. A Heading 3 called **Earlier** (or Earlier in my career) holds the line about her earlier career | `cv.job.<n>.title`, `.organisation`, `.client`, `.from`, `.to`, `.summary.1`…, and `cv.earlier` |
| **Skills and tools** (or Skills, Tools) | Each line `Area: detail`, split at the first colon | `cv.skill.<n>.area`, `.detail` |
| **Education** (or Qualifications) | A Heading 3 for each award, then `School:` and `Place:` lines | `cv.education.<n>.award`, `.school`, `.place` |
| The last heading, one the CV does not know | The closing: its heading, and the paragraphs under it | `cv.closing.heading`, `cv.closing.body` |

- The CV and the quote on the About page show the opening paragraphs from
  the second on (a single paragraph is shown as it is). The first, the line
  that introduces her by name, is kept with them.
- **Dates** takes `2021 to 2026`, `2021–2026`, `2021 - 2026` or
  `2026 to present`; one year alone is when the job began. **Organisation**
  also reads Organization or Company.
- **Client** and **Place** belong to that one entry: leave the line out and
  the job names no client, the qualification no place. Leave out
  `Organisation:`, `Dates:`, `School:` or a job's lines, and the entry keeps
  the words the page had at that place in the list; write them for every
  entry, as the starting body does.
- **The closing** is the body's last heading when the CV does not know it and
  it comes after the CV's own parts, so a part of notes at the very end would
  become the closing.

```
## Profile
I'm Megan Williams, a London-based product, experience, and web designer.
I design digital experiences people can move through: websites, products, ...

## What I do
- Product and UX design
- Web design and development
I'm comfortable moving between strategy, research, interaction design, ...

## Selected work
### Google Retail Training
I rebuilt the engagement architecture and certification pathways for Google Retail Training.

## Experience
### Digital Experience Designer and Enablement Lead
Organisation: Quadmark
Client: Google
Dates: 2021 to 2026
I worked across Waymo, Chromebook, Made by Google, and Google Retail Training.
### Earlier
Earlier in my career, I worked as a ballet dancer, dance teacher, and ...

## Skills and tools
- Product and UX design: User research, journey mapping, usability testing, ...

## Education
### BFA Dance
School: Cornish College of the Arts
Place: Seattle

## Let's make something people want to move through
If you're working on a digital product, learning experience, website, ...
```

### The About page (`about`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading) | The title page: a `Job title:` line, a `Roles:` line (the roles under her name, commas between), and the line under them | `profile.jobTitle`, `profile.role.1`…, `profile.tagline` |
| **In short** (or Bio, Short bio) | Her one-sentence bio, in the third person | `profile.description` |
| **Contact** (or Profiles, Find me) | A list item for each profile, `Label (handle): note`: the box under In short, beside her address (and the footer, `/links` and the Follow box under each field note). Matched by label, or by its place when renamed; a paragraph there is not a profile | `profile.social.<id>.label`, `.handle`, `.note` |
| **Founder, builder, designer, artist** (the name the page gives the four facets, read by screen readers; or Facets, The four roles) | A Heading 3 for each facet, its role, then a `Heading:` line, its paragraphs, and a `Link:` line: its link's words (where it goes stays in the code). Matched by role | `profile.facet.<n>.role`, `.heading`, `.body.1`…, `.more` |
| **Questions** (or Questions and answers, FAQ) | A Heading 3 for each question, the paragraphs under it its answer | `profile.question.<n>.q`, `.a` |
| **P.S.** (its mark; or PS, Postscript, Field Notes) | The postscript that ends the page, its one way on: a line, in italic under the pencilled "P.S.", and a `Link:` line, the words of its link to Field Notes. The note between them is Field Notes' own intro (`field-notes.intro`), so it is not written here. The mark is its Site Copy row's (`profile.ui.ps.mark`); the heading only names the part | `profile.ui.ps.line`, `.link` |
| **Elsewhere** | No longer on the page. A body written before it had a Contact part may keep its profiles here, matched by label alone; nothing else here is read | |

These words are who she is everywhere, not on the About page alone: her job
title is in the CV's header, her roles and line on the Links page, and all of
it in what search engines and `llms.txt` are told. Three things on the About
page are not in its body: `profile.knowsAbout`, which no page shows, stays
its Site Copy row; the quote under "In short" is the CV's opening paragraphs
(the CV's row); its Selected work list is each piece of work's own name
and line (`book.project.*`, the Work rows'); and the note in its postscript
is Field Notes' intro (`field-notes.intro`).

```
Job title: Product, UX and Web Designer
Roles: Founder, Builder, Designer, Artist
Product, UX and web designer in London. Founder of Denot, Starboard Manifest and The Dead Good Club.

## In short
Megan Aileen Williams is a London-based product, UX and web designer, ...

## Contact
- GitHub (maewills): Code, experiments and things built in the open
- LinkedIn (in/maewills): Career, recommendations and longer posts

## Founder, builder, designer, artist
### Founder
Heading: Denot, Starboard Manifest and The Dead Good Club
Megan founded Denot, her one-person London studio, ...
She is founder and product designer of Starboard Manifest, ...
Link: See the work

## Questions
### What is Denot?
Denot is Megan Aileen Williams's one-person design and development studio in London. ...

## P.S.
The workings behind all of this live in the Field Notes.
Link: Read the Field Notes
```

### The Links page (`links`)

Each list item is a button, `Label: note`, matched to the page's by its
label. They need no heading (under one called **Links** or **Buttons** works
too), and a paragraph is a note to yourself. The buttons' order, and where
each goes, stay in the code (`src/lib/site/links.ts`); the newest Field
Note's button is the page's own. The roles and the line under her name are
the About row's.

```
- See my work: Case studies, and the stories behind them
- My CV: Experience, skills and education
- Say hello: hello@denot.app
```

### Sponsor (`sponsor`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading) | The intro under the page's title | `support.ui.intro` |
| **Buy me a coffee** (its title) | The section's title, and the line under it | `support.ui.coffee.heading`, `support.ui.coffee.intro` |
| **Sponsor a project** (its title) | The same | `support.ui.sponsor.heading`, `support.ui.sponsor.intro` |
| **Get involved** (its title) | The same | `support.ui.involved.heading`, `support.ui.involved.intro` |
| A divider, or a heading **Thanks** (or Thank you) | The thank you that closes the page | `support.ui.thanks` |

The buttons, the projects' cards and the words on them stay as they are: the
ways to give are Site Copy rows with a Link (`support.way.*`), and each
project's words are its own (`book.project.*`).

```
Denot is one person in London. Much of what I make is free to use: ...

## Buy me a coffee
A one-off thank you, of any size, or a small sum each month.

## Sponsor a project
Back REPO THEM through GitHub Sponsors: its hosting and upkeep, ...

## Get involved
Two of the free projects grow by people joining in, not only by money.

---
Thank you. Every coffee and every sponsor goes back into the work.
```

### Privacy (`privacy`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading) | A `Last updated:` line (or `Updated:`) | `privacy.updated` |
| **Information We Collect** (its title) | The intro, then a bullet for each kind of information, its label in bold | `privacy.collect.title`, `.intro`, `.logData.label` and `.logData`, `.cookies.label` and `.cookies`, `.analytics.label` and `.analytics` |
| **How We Use Information** (its title) | The intro, then the list: the whole list, a bullet each | `privacy.use.title`, `.intro`, `privacy.use.1`… |
| **Cookies** (its title) | The intro; a paragraph for each kind of cookie, its label in bold; a bullet for each service, its name in bold; then the line about changing your choice | `privacy.cookies.title`, `.intro`, `.essential.label` and `.essential`, `.season.label` and `.season`, `.analytics.label` and `.analytics`, `.posthog.label` and `.posthog`, `.ga.label` and `.ga`, `.choice` |
| **Data Security** (its title) | Its paragraph | `privacy.security.title`, `.body` |
| **Third-Party Services** (its title) | Its paragraph | `privacy.thirdParty.title`, `.body` |
| **Your Rights** (its title) | The intro, then the list: the whole list | `privacy.rights.title`, `.intro`, `privacy.rights.1`… |
| **Contact Us** (its title) | The intro, then an `Email:` line | `privacy.contact.title`, `.intro`, `privacy.contact.email` |
| A divider, or a heading **Footnote** | The small print at the end | `privacy.footnote` |

The page's title (`privacy.title`), the labels `Last updated:`, `Email:` and
`Website:` (`legal.*`) and the Cookie settings button stay Site Copy rows. In
a part with a list, text before the bullets is the intro; in Cookies, text
after the labelled lines is the line about changing your choice. Keep
`{cookie}`, `{cookie2}` and `{button}` where the cookie names and the button
go.

```
Last updated: 28 November 2026

## Information We Collect
We collect information to provide better services to all our users. ...
- **Log Data:** When you visit our website, our servers may record ...
- **Cookies:** We use cookies and similar technologies to enhance ...

## How We Use Information
We use the information we collect to:
- Provide, maintain, and improve our services
- Analyze and understand how our website is used

## Cookies
We use cookies to enhance your experience on our website. ...
**Essential Cookies:** Required for the website to function properly.
- **PostHog** (PostHog Inc., data hosted in the EU): cookie {cookie}, ...
You can change your choice at any time: {button}. ...

## Contact Us
If you have any questions about this Privacy Policy, please contact us at:
Email: privacy@denot.app

---
This privacy policy is subject to change without notice. ...
```

### Terms (`terms`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading) | A `Last updated:` line, and the welcome | `terms.updated`, `terms.welcome` |
| **Services**, **Intellectual Property**, **Client Work**, **Limitation of Liability**, **Privacy**, **Termination**, **Changes to Terms** (each its title) | Its paragraph | `terms.<section>.title`, `.body` |
| **User Responsibilities** (its title) | The intro, then the list: the whole list | `terms.responsibilities.title`, `.intro`, `terms.responsibilities.1`… |
| **Contact Information** (its title) | The intro, then an `Email:` line | `terms.contact.title`, `.intro`, `terms.contact.email` |
| A divider, or a heading **Footnote** | The small print at the end | `terms.footnote` |

The sections are in the page's order: Services, User Responsibilities,
Intellectual Property, Client Work, Limitation of Liability, Privacy,
Termination, Changes to Terms, Contact Information.

```
Last updated: 11/30/2026
Welcome to Denot. These Terms of Service govern your use of our website ...

## Services
Denot provides digital design, development, and consulting services. ...

## User Responsibilities
As a user of our services, you agree to:
- Use our services for lawful purposes only
- Respect intellectual property rights

---
These terms of service are subject to change without notice. ...
```

### Art (`art`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading) | The intro under the page's title | `art.ui.intro` |
| **Image-making** (its title) | The line under it, a `Credit:` line, then a Heading 3 for each drawing: its caption, with an `Alt:` line (or `Alt text:`), its description for screen readers. Matched by caption | `art.ui.drawings.heading`, `art.ui.drawings.intro`, `art.credit`, `art.drawing.<n>.caption`, `.alt` |
| **Dance**, **World Zombie Day: London**, **Fiction**, **Midori Note**, **Birdie Jung**, **The Etsy shop** (each its title) | The chapter's paragraphs: the whole list | `art.section.<id>.title`, `art.section.<id>.body.1`… |

Keep `{name}` in the intro where her name, a link to the About page, goes.
The drawings and these chapters are the code's (`src/lib/site/art.ts`); a
new chapter is added with an Art row of its own
([Adding work or a chapter from Notion](#adding-work-or-a-chapter-from-notion)). The pictures set on Art rows, and the words
of the chapters' own pictures, stay with the Art rows and Site Copy.

A chapter's own Art row is the one place for its words: where the row has a
Title, a Description or a page, those show, whatever this page's body says
under the chapter's heading ([Art](#art)).

```
{name} was a dancer before she was a designer. ...

## Image-making
The creatures and autumn scenes that live on this site: ...
Credit: Art direction and image-making by Megan Aileen Williams, made with AI image tools.
### The black cat
Alt: A black cat with yellow eyes, drawn in ink and coloured pencil

## Dance
Megan trained as a dancer and holds a BFA in Dance from Cornish College of the Arts in Seattle.
She worked as a ballet dancer, a dance teacher, and Assistant Director of a modern dance company: ...
It is where her design work comes from. ...
```

### Work (`work`)

| Heading | What it holds | Slots |
|---|---|---|
| (the words before the first heading) | The intro under the page's title | `portfolio.ui.intro` |
| Each theme, by its title: **Zero-to-one products**, **Learning journeys at scale**, **Small worlds and play**, **Public and community** | The theme's title, and the line under it | `portfolio.theme.<id>.title`, `.intro` |
| **P.S.** (its mark; or PS, Postscript) | The postscript that ends the page, as the About page's does, its way on to About: a line, in italic under the pencilled "P.S.", and a `Link:` line, the words of its link. The note between them is her own tagline (`profile.tagline`), so it is not written here. The mark is its Site Copy row's (`portfolio.ui.ps.mark`); the heading only names the part. Known by its name alone: a heading after the themes that names nothing is never read into it | `portfolio.ui.ps.line`, `.link` |

A Work row's **Theme** files its work under the chapter whose title it names,
as the code has the title or as Notion has it now. So when you rename a theme
here, change the **Theme** of its Work rows to the new title too, or they go
back to the chapter the code files them under. The work itself is the Work
rows' and their pages' ([A piece of work's own row](#a-piece-of-works-own-row)).

```
Digital experiences people can move through, by {name}.

## Zero-to-one products
From a blank page to something shipped: strategy, design, build and measurement.

## Learning journeys at scale
Journeys, dialogue and systems that help large groups of people learn, and keep going.
...

## P.S.
The hand behind these pages has a page of her own.
Link: About the author
```

### The home page (`home`)

The home page's headings only name its sections: the eyebrow labels
(`intro.label`, `work.label`, `about.label`, `xd.label`) stay Site Copy rows.
Each section's own title is a `Title:` line. The words before the first
heading are not read.

| Heading | What it holds | Slots |
|---|---|---|
| **Hero** | `Prehead:`, `Title:` and `Subtitle:` lines, then the paragraph under them | `hero.prehead`, `hero.title`, `hero.subtitle`, `hero.body` |
| **Intro** (or its eyebrow label) | A `Title:` line and the paragraph under it; a Heading 3 **Denot builds:** (its words are the list's heading) with up to five bullets; a Heading 3 **Cards** with the card's four lines | `intro.title`, `intro.body`, `intro.builds.heading`, `intro.builds.1`… to `.5`, `intro.card.1` to `.4` |
| **Selected work** (or Work, or its eyebrow label) | A `Title:` line | `work.title` |
| **About** (or its eyebrow label) | A `Title:` line, then up to eight paragraphs, and a quote block: the pull quote | `about.title`, `about.body.1` to `.8`, `about.pullquote` |
| **Builds** (or Experience design, or its eyebrow label) | A `Title:` line, the line under it, up to three bullets (the "If..." lines), then the closing line | `xd.title`, `xd.lead`, `xd.if.1` to `.3`, `xd.closing` |

**Fixed places.** The home page is drawn to a design, so its sections have a
set number of places. The card's lines and About's paragraphs fill their
places in order: write fewer and the rest keep their words; past the last
place, a line is not shown. An About paragraph with no words (its row
unticked or left empty, and not rewritten in the page since) is left out and
the section closes up. The pull quote sits after the fifth paragraph
wherever the quote block is. "Denot builds:" shows up to five bullets and the
"If..." lines up to three: write fewer and only those show. The buttons, the
scroll hint, the moon's alt text, the slider's words and the stamps stay Site
Copy rows.

```
## Hero
Prehead: MAKE A MARK
Title: Denot
Subtitle: AppCraft for the strange.
A maker-minded studio for custom apps, story-led sites, and digital worlds.

## Intro
Title: Digital spaces today can often feel templated or temporary.
Denot exists for the opposite instinct: ...
### Denot builds:
- Custom web applications and websites
### Cards
At Denot the job isn't simply to "build the thing."
It's finding the shape of it.

## About
Title: A London based one-person studio
Led by Megan Aileen Williams, working across concept, product design, ...
> That sensibility shows up in the builds as tone, pacing, and detail.

## Builds
Title: Builds
Digital spaces you can enter, explore, and remember.
- If you're building something with a point of view.
Denot is where that kind of work gets built.
```

### Starting a row

`npm run notion:page-body` prints each page's body as Notion's blocks,
written from the code's words, and the site reads it back to exactly those
words. `-- cv` (or any page's Slug, such as `-- privacy`) prints one page;
`-- --copy copy.json` lays a file of Site Copy's words (slot to words) over
the code's first. It talks to nothing.

Use it only to start a row whose page is empty, and only when you ask for
one. A page body already written is yours: nothing may write over it
([CLAUDE.md](../CLAUDE.md)). A page started this way holds the words of the
day it was written; a Site Copy row you edit after that still shows, as the
newest edit, until you edit that line in the page.

## Pictures of the work and the art

Pictures are set on the rows of the work and the art themselves, in the
**🎃 Denot content** database, in two properties under **Work and art**:

| Property | On a **Work** row | On an **Art** row |
|---|---|---|
| **Desktop Image** | The picture in the computer's frame | The chapter's pictures, one a file, as a computer shows them |
| **Mobile Image** | The picture in the phone's frame | The same pictures cut for a phone: the file at the same place in the list. Empty: the Desktop Image on every screen |

A row is read when **Published** is ticked and **Hidden** is not, and is tied
to its work or chapter by its **Slug**. An Art row with **Published**
unticked takes its chapter off the Art page (see [Art](#art)). Changes show
within a minute, with no deploy. Upload pictures as large as you like: the site sends each at the
width it is shown, as WebP.

### Work

A piece of work is shown on two screens, a computer's and a phone's: in the
book on the home page, in its case study (`/work/<id>`) and on its plate on
the Work page. Each frame's picture is the first of these that has one
(`src/lib/site/shots.ts`):

1. the work's row (Kind = Work, its **Slug** the work's id): the first file
   of **Desktop Image** or **Mobile Image**;
2. the **Image** of the frame's Site Copy row: `book.project.<id>.shot.desktop`
   or `.phone` for a case study, `portfolio.entry.<slug>.shot.desktop` or
   `.phone` for other work (the way pictures were first set from Notion);
3. the file the code names under `shots` (`src/lib/site/projects.ts`,
   `src/lib/site/portfolio.ts`), a file under `public/work/`.

A frame with none says "Coming soon"; a Work-page entry with no picture at
all keeps its drawing.

**Alt text.** Whichever picture shows, the work's row says what it shows, for
people who can't see it, in its **Text**
([A piece of work's own row](#a-piece-of-works-own-row)): upload a new
picture, reword its `Alt:` line. A frame its row does not describe takes
its slot's words (`book.project.<id>.shot.desktop`,
`portfolio.entry.<slug>.shot.phone`…): the slot's Site Copy row if it has one,
else the code's, which until written say "<name>, on a computer".

The row's Text also names whose pictures they are when they are not Megan's
own (`Credit: Images: Waymo`) and gives the words of the link to the live
work (`Link:`). `portfolio.ui.study` ("Read the case
study") leads to its own short study at `/work/<slug>`. Crop anything personal (a learner's name,
a debug line) out of a screenshot before it goes in. A frame is cut to fit
from the top, so a screenshot of a page's top shows as it was taken.

### Art

Each chapter of the Art page has a row (Kind = Art), its **Slug** the
chapter's: `drawings` (Image-making), `dance`, `world-zombie-day`,
`fiction`, `youtube` (Midori Note), `music` (Birdie Jung) and `etsy` (The
Etsy shop) (`src/lib/content/art-pictures.ts`).

- In **Image-making** they take the place of the drawings the code holds,
  in their order, each in a carved frame of its own. The site's nine are
  already there: replace one, reorder them, or add more.
- In any other chapter they take the place of the drawn plate that stands in
  until the chapter has pictures.

**Taking a chapter off the page.** Untick **Published** on its row and the
chapter leaves the Art page within a minute, words, pictures and all; tick
it again to bring it back. The chapters after it close up and renumber,
each keeping its own frame, and the page's structured data and `/llms.txt`
leave it out too. Unticking Image-making takes the drawings off. Tick
**Hidden** instead to keep the chapter but have the site pass over the row,
so the chapter shows the code's pictures (a row ticked Hidden is passed over
whether Published is ticked or not). A chapter with no row at all stays. To
add a chapter, add a row with a new Slug
([Adding work or a chapter from Notion](#adding-work-or-a-chapter-from-notion)).

On a phone (a screen under 768 pixels wide), each picture's **Mobile Image**
shows instead of its Desktop Image: crop a wide photograph tall for it, or
leave it out. Each is framed as a landscape or a portrait by its own shape.

**The chapter's words.** The row is the one place for its chapter, as a
Work row is for its work: its words, and for her art elsewhere its button
and its film:

| The row | Shows as | Slot |
|---|---|---|
| **Title** | The chapter's title | `art.section.<id>.title` (Image-making: `art.ui.drawings.heading`) |
| **Description** | The chapter's opening paragraph | `art.section.<id>.body.1` (Image-making: `art.ui.drawings.intro`) |
| The row's page | The paragraphs after it, in order | `art.section.<id>.body.2`… |
| **Link** | Where the chapter's button goes (`youtube`, `music` and `etsy` only) | `art.link.<place>`'s address (`art.link.bandcamp` for `music`) |
| A `Link:` line in **Text** | The words on the button | `art.link.<place>` |
| A film on the row's page | The film in Midori Note's frame, the video's caption under it | `art.section.youtube.video`, its address and its words |
| A line of Birdie Jung's page that is only a link to a track on Bandcamp | One of her tracks, in a frame of its own, in the page's order; the link's words its caption | `art.section.music.track.<n>`, its Link the track |

So for Midori Note, everything is on the row with Slug `youtube`: the
channel's address in **Link**, `Link: Watch on YouTube` in **Text** (its
pictures' words, if it has any, around it), and the film pasted onto its
page. Paste a YouTube or Vimeo film's address and choose **Embed** (a video
block, its caption the words under the frame) or **Bookmark**: the first
film on the page plays, and it is never one of the chapter's paragraphs. An
address left as a line of words, or a film's name linked to it, stays a
paragraph, as any link does. A film with no caption keeps the caption its
Site Copy row, or the code, gives. A Link off the place's own site (YouTube
for `youtube`, Bandcamp for `music`, Etsy for `etsy`) is passed over, so the
Site Copy row's, or the code's, address stands; YouTube's share tag is left
off. A chapter with no
button or film (Dance, say) passes over a Link, a `Link:` line or a film.

On the page, each paragraph, list item, quote or callout is one paragraph of
the chapter, and a blank line inside one block parts it in two. A heading is
yours, to find your way round: it is not shown, and neither is a picture or
a divider. A page that opens with the Description's own words says them
once. Together the Description and the page are the whole list: write more
paragraphs than the code has and they are added; write fewer and the rest
go. Image-making takes its Title and Description only: its credit and its
drawings have slots of their own.

What the row says wins over the Art page's own row ([Art (`art`)](#art-art)),
over the slots' Site Copy rows and over the code, so those slots need no Site
Copy row, and seeding never adds one. A button or a film counts as held once
the row gives both its words and its address: a row with the button's words
but no Link leaves its Site Copy row to hold the address. What the row
leaves empty stays as they have it. A paragraph of its page that is a single
link (a track's name linked to the track) is a link on the page, in a new
tab, save in Birdie Jung's, where a link to a track on Bandcamp hangs that
track in a frame instead. A row whose Slug names no chapter of the code's is
a new chapter
([Adding work or a chapter from Notion](#adding-work-or-a-chapter-from-notion)).

**The pictures' words.** The row's **Text** gives the pictures' words, a paragraph each,
in the same order as the files, with a blank line between (Shift+Enter in
Notion). Its lines are the caption; a line starting `Alt:` is what the
picture shows, read to screen readers and not shown, as in a note's caption:

```
Giselle, Seattle, 2009
Alt: Four dancers mid-leap on a bare stage under a blue light

Rehearsal
Alt: A dancer stretching at the barre
```

A picture with no `Alt:` line is described by its caption, or with neither
by `art.picture.alt` ("Dance: picture 2"). A bare `Alt:` marks it as
decoration. A line starting `Link:` is the button's words, wherever it
stands, and never a picture's. The code's drawings keep their words in their slots
(`art.drawing.<n>.`), which show only while the Image-making row has no
pictures.
