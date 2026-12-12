# What a page weighs, and keeping it light

Most of what a visitor downloads is pictures, and most of those are the
paintings the seasons are drawn with. This page covers how they are served,
the fonts, which pictures load first, and how to measure a change.

- [The paintings served as they are](#the-paintings-served-as-they-are)
- [Fonts](#fonts)
- [Which pictures load first](#which-pictures-load-first)
- [The cookie banner](#the-cookie-banner)
- [Headers](#headers)
- [Measured](#measured)
- [Measuring a change](#measuring-a-change)
- [What is still open](#what-is-still-open)

## The paintings served as they are

A picture drawn through `next/image` (the drawings, the screenshots of the
work) is resized and re-encoded by Next for each screen, so its original can
be as large as it likes. A CSS background or a plain `<img>` is not: the
browser takes the file as it is. Those are:

| Picture | Where | Served as |
| --- | --- | --- |
| The hero's landscape | `Hero.tsx`, the width of the screen | `public/scenes/hero-landscape.webp`, 1536 x 1024 |
| The river behind "How we work" | `seasons.css`, the width of the screen | `public/scenes/autumn-river-flipped.webp`, 1536 x 1024 |
| The night's moon | `seasons.css` and `MoonMinimal.tsx`, 160px across | `public/scenes/moon.webp`, 624 x 416 (half) |
| Autumn's two piles | `Footer.tsx`, up to nine tenths of a phone | `public/seasons/autumn/pile-main.webp`, `pile-alt.webp`, 1024 x 1403 |
| Autumn's fourteen leaves | `FallingLeaves.tsx`, `Footer.tsx`, `SeasonPrompt.tsx`, 82px at most | `public/seasons/autumn/leaf-1.webp` to `leaf-14.webp`, a quarter |
| The slider's sign | `BeforeAfterSlider.tsx`, its own size on a 2x screen | `public/slider/sign.webp`, 300 x 200, lossless |

Their originals, the transparent PNGs they were painted as, are in `art/`
(`art/scenes/`, `art/seasons/autumn/`, `art/slider/`), and stay the masters:
the mask scripts read them (`scripts/foliage-mask.py art`,
`scripts/trunk-mask.py art`, `scripts/links-scene.py`). `npm run pictures`
(`scripts/pictures.ts`, its list `PICTURES`) encodes each to WebP:

- quality 90, with sharp YUV, so the coloured pencil's oranges stay as drawn
  (measured against the originals: a mean colour difference of about one
  just-noticeable step, ΔE2000 0.9 to 1.5, with no shift in hue or lightness);
- the alpha kept exact: every outline is its original's to the pixel, the
  piles' mounds, the leaves' points and the sign's edge, and a test fails
  if one pixel of an outline moves;
- the same shape as the original, so nothing on the page moves. A picture
  drawn small is shrunk to what a 3x screen needs and no further (`scale`);
- the sign lossless, every pixel as painted.

Together they went from 9.1 MB to 1.2 MB. The other seasons' pieces were
already WebP (`docs/seasons.md`).

To change one, replace its original in `art/` and run `npm run pictures`
(or `npm run pictures -- moon` for one). `npm run pictures -- --check`
changes nothing and fails if a picture is missing, the wrong shape, or no
longer its original. `scripts/pictures.test.ts` runs the same check with the
unit tests, and fails if a PNG or JPEG is put back in `public/scenes`,
`public/seasons` or `public/slider`.

Each picture's old PNG address still lands, for good, on its WebP
(`next.config.ts`, with the files moved out of the root of `public/`), for a
page open across a deploy and anything that held the address.

## Fonts

Fraunces is fetched without its softness axis (`SOFT`): nothing on the site
sets it, every page draws its default, and without it its Latin files weigh
half as much (82 KB italic, 67 KB roman, from 149 KB and 121 KB). The pixels
are the same: every weight from 300 to 900, at sizes from 12 to 120px, at
optical sizes 9 and 144, roman and italic, drew identically with and without
the axis. `src/app/fonts.test.ts` fails if something starts setting `SOFT`,
which would then need the axis back in `src/app/fonts.ts`.

## Which pictures load first

- A case study at its own address (`/work/<id>`) loads its computer's
  screenshot at once and before everything else (`fetchpriority="high"`),
  as the largest thing on its first screen, and the phone's at once beside it
  (`ProductShot`'s `lead`, `StudyShots`). In the panel over the home page they
  wait, as the home page's first screen is its own
  (`src/components/work-parts/ProductShot.test.tsx`).
- A Field Note's cover loads at once and first; the pictures in its body only
  as they near the screen, each in a box already its own shape: the page
  reads each picture's size from its file once, and keeps it for as long as
  the file is the same (`src/lib/content/note-pictures.ts`, as the Art page
  does), so the words under a picture never jump when it arrives.
- The home page's moon is asked for in `<head>` and first
  (`fetchpriority="high"`, `MoonMinimal.tsx`): on a phone it is the largest
  thing the opening paints, and asked for at the usual priority it waited
  behind the stylesheet and fonts on a slow connection.
- The Festive bulb loads at once: it is on the first screen wherever it
  shows, and weighs a few KB.
- The book's drawings, every character, load at once, so a page never turns
  to a blank one, but low (`fetchpriority="low"`, `Folio.tsx`), and so do
  autumn's leaf piles at the foot of the page (`Footer.tsx`), a long scroll
  down every page they are on, and the slider's sign, 4,600px down the home
  page (`BeforeAfterSlider.tsx`). React puts a picture that is neither lazy
  nor low in the page's `<head>` as a preload, ahead of the stylesheets and
  scripts: these eight pictures, about 290 KB on a phone, were fetched
  first and held back the page's scripts on a slow connection. Marked low,
  none is in the head
  (`Folio.preload.test.tsx`, `Footer.test.tsx`,
  `BeforeAfterSlider.test.tsx`), and on the slow phone in "Measured" the
  home page's scripts are all in 2.1 s sooner (6.9 s to 4.8 s), so it
  answers a tap that much sooner. The drawings are in by 5.5 s, the sign by
  6.6 s and the piles by 7.8 s, well before anyone reaches them. The leaves,
  which fall across the first screen, and the Festive bulb are still asked
  for at once.
- Everything else waits until it nears the screen (`loading="lazy"`). A lazy
  picture gives its shape (`width` and `height`, or `aspect-ratio`), so its
  box is kept for it and nothing moves when it arrives.

Chrome lists a lazy picture whose CSS width or height is `auto` as "without
explicit dimensions" even when its `width` and `height` keep its box (the
drawings in the book, the pictures on Art). Those are kept: their box is
known, and the audit measures no layout shift. A Field Notes card's cover
and the work's screenshots carry no size either, and need none: each fills
a frame of a fixed shape (`.fn-card-cover` is 16:10), so nothing can move.

## The cookie banner

On a first visit the cookie banner is the largest thing on a phone's
screen, so it is what the browser counts as the page's largest paint
(LCP, one of the three Core Web Vitals). Script used to draw it: once the
page's script had loaded and run, a second's pause, then it slid in. On a
slow phone that was the last thing to paint, six to seven seconds in.

It is now in every page's HTML, hidden. A few bytes of script at the top of
`<head>` mark a visitor who has not chosen, before anything paints
(`data-consent="unset"` on `<html>`, `src/lib/analytics/boot.ts`), and CSS
shows them the banner from that first paint, sliding up with the same
slide as the page first paints; since 11 December 2026 it no longer waits a
second first (`globals.css`, "The cookie pop-up"; with reduce motion, no
slide). It sits 20px in from either side of the window, at most 500px
wide; until then, on a phone, it ran 20px past the right edge. The page's script, once it runs, keeps it open, slides
it out when a choice is made, and slides it in again from "Cookie
settings". A visitor who has chosen never sees it, and with scripting off no
one does, as before: without script nothing is collected to ask about.

On a slow phone the banner can so be up seconds before the page's script.
Its two buttons answer from the start: until that script has the banner,
the same few bytes of script take a tap, keep the choice exactly as the
banner keeps it, mark `<html>` with it (`data-consent="all"` or
`"essential"`, which CSS slides the banner out on, and which
`readConsent()` reads where storage is blocked), and say the banner has
closed, for the season's bookmark. When the page's script runs it acts on
that choice as on one it took itself: analytics start only after "Accept
All". If another tab then changes or clears the choice kept, this tab
follows it, as it always has, and the early mark gives way
(`forgetEarlyChoice()`, `syncConsentFromStorage()`): cleared, tracking
stops here too. "Read the privacy policy" is a plain link and always works.

`e2e/analytics.spec.ts` holds it: with the page's script held back, the
banner still comes up, within half a second of the first paint, with its
0.8 s slide, inside the window at 320, 390 and 1440px wide, and never for a
visitor who has chosen; a choice tapped then is kept, sends
nothing, and is acted on once the script runs. `src/lib/analytics/boot.test.ts`
holds the mark to `readConsent()`, storage blocked included, and the kept
choice to `writeConsent()`; `CookieConsent.test.tsx` runs the script against
the banner as the server draws it.

## Headers

The site sends no `X-Powered-By` header (`poweredByHeader: false` in
`next.config.ts`): it told visitors nothing and named the server.

Every address but `/media` sends the same five (`SECURITY_HEADERS` in
`next.config.ts`):

| Header | What it holds |
| --- | --- |
| `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'` | No other site can frame a page under a look of its own (and click through it); a `<base>` slipped into a page can't move its links; no plugin runs; nothing posts a form off the site |
| `X-Frame-Options: DENY` | The same refusal for browsers older than `frame-ancestors` |
| `X-Content-Type-Options: nosniff` | A file is read as the type it is sent as, never guessed |
| `Referrer-Policy: strict-origin-when-cross-origin` | Another site is told which site a visitor came from, never which page |
| `Permissions-Policy: camera=(), microphone=(), geolocation=()` | Nothing on a page can ask for these; the films' and the shop's frames keep what their `allow` asks (autoplay, full screen, payment) |

The policy has no `script-src`. A strict one needs a fresh nonce in every
page, which would render every page on every visit instead of serving it
built; and nothing from Notion or a visitor reaches a page unescaped (React
escapes it, and only `<Markup>` writes the site's own markup as it is:
`src/lib/html/markup.ts`, held by lint), which is what stops a script
getting in.

`frame-ancestors 'none'` stops every site framing a page, her own Notion
embeds included. To let one in, name it there (`frame-ancestors
https://www.notion.so`) and drop `X-Frame-Options`, which can only say all
or none.

`/media` sends its own set instead (`src/app/media/[...parts]/route.ts`):
a policy that runs nothing (`default-src 'none'`, `sandbox`), so a drawing
uploaded to Notion can't run as the site when opened on its own. The site's
policy leaves `/media/` out, because two policies sent together hold only
where the host keeps both. `next.config.test.ts` holds both, and the
end-to-end specs check what a built site sends (`e2e/site-pages.spec.ts`,
`e2e/field-notes.spec.ts`).

The paintings are served under their own names, not names that change with
their contents, so they are not cached for a year: a painting replaced
under the same name would stay old in a returning visitor's browser, out of
step with the masks drawn from it. Each answers a returning visitor's
browser with "not changed" instead, which costs a moment and no download.

## The analytics proxy

PostHog's traffic goes through `/ingest` on this site
([analytics.md](analytics.md)). The proxy answers from the site's own address, so it passes
on only what posthog-js sends, by path (`rewrites()` in `next.config.ts`):

| Asked for | Passed to |
| --- | --- |
| `/ingest/e/…`, `/s/…`, `/i/…` (events, recordings, logs) and `/flags/…` | PostHog's ingestion host, `eu.i.posthog.com` |
| `/ingest/api/surveys`, `product_tours`, `web_experiments`, `early_access_features`, `conversations` (and under them) | the same |
| `/ingest/static/<file>` (the recorder, the surveys) | PostHog's assets host, `eu-assets.i.posthog.com` |
| `/ingest/array/<this project's key>/config` and `config.js` | the same |

Anything else under `/ingest` is the site's 404: PostHog's private API
(`/api/users/@me/`, `/api/projects/`), its login page, and another
project's scripts, which would otherwise run on a page as the site's own.
The paths under `e`, `s` and `i` are named by PostHog's remote config (it
says `/i/v0/e/` for events), so those three are taken whole. A path's
letters are held to PostHog's: no `..`, which the host resolves after the
match, and no dot outside a static file's name.

Site apps (`/site_app/…`) are not passed on: the project has none, and one
would be a stranger's script under the site's name. Turning one on in
PostHog needs a rule here first.

`next.config.test.ts` reads every path the installed posthog-js asks for
and fails on one the proxy would refuse, so an upgrade that asks for a new
path fails there until it is let through. A new posthog-js goes in only
once it is two weeks old (`npm install posthog-js@<version>
--before=<two weeks ago>`): its packages have been hit by a supply-chain
worm before. `e2e/analytics.spec.ts` checks a built site against the
stand-in PostHog.

## Measured

The same 29 pages before and after the paintings, fonts and first pictures
above, built against the stand-in Notion and served on this machine, on a
phone (412 x 823) and a computer, unthrottled, one run each, on
11 December 2026:

| Page | Before | After |
| --- | --- | --- |
| Home, on a phone | 10.4 MB (pictures 9.5 MB, fonts 392 KB) | 2.1 MB (pictures 1.4 MB, fonts 270 KB) |
| About, on a phone | 2.7 MB | 0.77 MB |
| Every other page | 1.4 to 2.8 MB | 0.6 to 1.1 MB |

Largest paint, layout shift and blocking time stayed good on every page.

The same build on a slow phone (412 x 823, the CPU four times slower, slow
4G, the median of three loads each) on a first visit, before and after the
cookie banner came into the HTML and the moon was asked for first:

| Page | Largest paint before | After | What it is |
| --- | --- | --- | --- |
| About | 6.95 s | 3.15 s | the cookie banner |
| A Field Note (style sample) | 7.16 s | 3.20 s | the cookie banner |
| A Field Note (Haunting the Grid) | 7.19 s | 3.50 s | the cookie banner |
| A case study (Starboard) | 5.96 s | 2.84 s | the cookie banner |
| Home | 2.80 s | 2.80 s | the moon |

Then the banner stopped waiting a second after the first paint (11 December
2026), and its largest paint became the first paint; the same phone and
loads:

| Page | Largest paint before | After |
| --- | --- | --- |
| About | 3.15 s | 2.38 s |
| A Field Note (style sample) | 3.20 s | 2.37 s |
| A Field Note (Haunting the Grid) | 3.50 s | 2.43 s |
| A case study (Starboard) | 2.84 s | 2.44 s |
| Home | 2.80 s | 2.79 s (the moon) |

What is left of the banner's is the page's first paint, about two seconds
on that phone. The moon
was asked for 1.34 s after the page arrived, and is now asked for at once
(0.05 s): it is ready before the first paint, so the home page's largest
paint is now its first. A returning visitor, who is not asked, sees the
largest paint at 2.3 to 2.9 s on every page. The style sample's layout
shift on a phone went from 0.16 to 0.02 once its pictures held their place.
The leaf piles were checked against the live site at 1440 and 390 pixels:
the same mounds in the same places, their outlines identical to the pixel.

The book's drawings and the piles marked low (above) were measured on one
build, the same phone, a returning visitor, seven loads of each taken in
turn, the page as it was put back by rewriting its HTML (the five drawings'
preloads in the head): the home page's scripts were all in at 6.9 s
(6.6 to 6.9) before and 6.0 s (5.9 to 6.1) with the drawings low, then
5.0 s (4.8 to 5.1) with the piles low too, and 4.8 s (4.6 to 5.0, six
loads) with the sign low as well. The first paint, the largest paint and
the blocking time moved within their noise.

An audit tool counts a pile shown small as "larger than shown" once for
each place it stands: the file is 76 KB and downloaded once. It stays full
size, as the widest pile on a phone is 363 pixels across, 1089 on a 3x
screen.

## Measuring a change

Build the site against the stand-in Notion and PostHog, as the end-to-end
tests do, serve it on a port, and run a page-weight and Core Web Vitals audit
on it (Lighthouse, or any tool that records the bytes by type), before and
after the change, under the same conditions. A local build carries no CDN
caching or compression of its own: what Vercel adds (Brotli for scripts and
styles, caching) is the same before and after.

## What is still open

- A film uploaded to a Field Note holds a film's shape (16:9) until its own
  arrives (`globals.css`, `.fn-prose video.n-media`), so most never move; an
  upright one, filmed on a phone, grows taller then. Its shape is not in the
  note to read beforehand. A film from YouTube or Vimeo keeps its shape.
- The home page weighs most in its scripts after its pictures: GSAP, Lenis
  and the season's motion. On the slow phone above its main thread is busy
  for about 0.7 s before it answers (blocking time), and opening the menu
  takes 0.18 to 0.31 s to show. Traced (11 December 2026): the menu's own
  work is 4 ms; the rest is the tap waiting behind other work, the page
  taking its script in (0.2 s at about 5 s) and, in autumn, the falling
  leaves, drawn every frame for their 30 seconds. Real visitors' numbers
  (PostHog, the 30 days to 11 December 2026, the owner's own visits left
  out) are good on both: on a phone the slowest quarter of taps answer in
  0.15 s or less (0.19 s on the home page, her own visits
  counted), with a largest paint of 0.63 s
  and no layout shift; on a computer 0.10 s and 0.52 s. That is 113 phone
  and 622 computer visits, from visitors who allowed analytics: enough to
  watch, not yet to settle. The leaves are as she wants them, and stay.
- In a trace, most of the main thread's time while the leaves fall is the
  browser handing each frame to the screen ("Commit"), with or without the
  leaves drawn: a headless browser drawing without a graphics chip, so it
  says little about a phone. Field numbers, above, are what to go by.
- The first paint on that phone is about two seconds on every page. Traced:
  0.3 s of it is laying out the home page's 590 elements once its
  stylesheets are in (three, 39 KB compressed); the rest is the connection.
  Nothing there is the site's script, which runs later.
- The river behind "How we work" (380 KB) is fetched with the page, as a
  CSS background is, though it is far down. Not fetched until near, the
  home page's scripts would be in about 0.7 s sooner again on the slow
  phone (5.1 to 4.4 s with the piles low, measured as above). That needs script to fetch it as it nears,
  and without script it would not show: a choice about how the page
  behaves, so it is hers to ask for.
