# Entrances

Some of the site comes in by script: the home page's opening (the title
letter by letter, the words under it, the buttons), the nav's links and its
logo, the Festive lightbulb, the home page's sections rising as they scroll
into view, and every Field Notes and inside page's `Reveal`. An entrance is
how each of those pieces arrives.

**The rule: a piece that script brings in is unseen from the very first
paint.** It never shows, goes and comes back.

That used to happen on every first load, and whenever the home page started
again in a new season. The server drew every piece visible. The browser
painted it. Script loaded a moment later, hid each piece so that it could
bring it in, then brought it in. On the home page the words and the nav
showed over the night for a quarter of a second, vanished, then rose again;
on `/about` the whole page painted, went blank and came back.

## What a visitor sees

- **The home page, first load:** the night and the moon alone, then the
  opening as it always was. The nav's links come in with it; the logo waits
  for the title to fly up and become it ([title-flight.md](title-flight.md)).
- **An inside page, with a mouse or trackpad:** the page's frame, then its
  words rise into place as they come into view.
- **On a phone or tablet:** the home page's opening plays as on a desktop.
  Nothing rises into view on a touch screen, so the sections below it and
  every inside page are simply there from the first paint.
- **With "reduce motion" on:** nothing waits. The home page opens in
  daylight, its words already there: no night, no moon. (Before, the night
  was drawn and only the opening lifted it, so it stayed dark for good.)
- **A change of season on the home page:** as dusk falls, the page's own
  pieces (its words, the nav, the lightbulb, the cookie pop-up) go with the
  day, and the dusk falls to exactly the night the page opens on. Under it
  only the landscape and the moon are left, which is what the page that
  starts again opens on, so the reload itself cannot be seen
  ([seasons.md](seasons.md), "What a visitor sees", point 4).
- **With scripting off:** everything is there at once. The home page's night
  holds, then lifts, and the moon sets, as script would have done it.
- **If script never arrives** (a failed download, a blocker): after 8
  seconds the pieces fade in anyway, and the home page's night and moon lift.
- **If script arrives late** (after those 8 seconds, on a very slow
  connection): what CSS has already shown stays shown. Script does not hide
  it to play an opening that is over, and the title does not fly (the logo
  is simply in the nav).
- **Nothing moves as the page loads.** Every section of the home page down
  to the "How we work" band is as tall on its first paint as once script has
  run, so the words a visitor is reading never jump. Spacing that differs on
  a phone is set in CSS, under a media query, never by script after the page
  has loaded: Selected Works used to take its phone spacing from script, and
  the page jumped 116 px on a phone as it loaded.

## How it works

**Markup.** An element with `data-entrance` holds an entrance. Its value is
its kind, which says when its pieces wait:

| Kind | Waits | Used by |
|---|---|---|
| `motion` | wherever motion is welcome | the hero, the nav, the lightbulb |
| `desktop` | with motion welcome, and a mouse or trackpad (not a touch screen) | `Reveal`, `Intro`, `HowWeWork`, `UnderLeafSection` |

Each piece inside it carries `data-enter`, inside `Reveal` as on the home
page: the one marker for every entrance. The home page's nav logo is
`data-enter="flight"`: it waits until the title's flight has begun.

**CSS hides** (`src/app/globals.css`, "Entrances"). Every piece is drawn at
`opacity: var(--enter)`. `--enter` is a registered number, 1 by default;
under its kind's conditions each `data-entrance` sets it to 0, so its pieces
are drawn unseen from the first paint.

**Script brings in.** A component asks `entrancePlays(kind, element)`
(`src/lib/motion/entrance.ts`): are its kind's conditions met, and is
`--enter` still 0? If so, it takes each piece over with an inline style
(GSAP's `fromTo`, from 0 to 1), which wins over the stylesheet. If not, the
pieces are already on show as they are, and it leaves them be. CSS and
script read the same conditions (`ENTRANCE` in `entrance.ts`), and a test
holds the stylesheet to them, so CSS never hides a piece that script will
not bring in.

**The clock.** Each `data-entrance` runs `enter-anyway`, an animation that
turns `--enter` to 1 over 0.8 s, starting 8 s after it is drawn
(`ENTER_ANYWAY_MS`, `ENTER_ANYWAY_FADE_MS`). Where script has taken a piece
over, its inline style wins and the clock changes nothing. Where it never
came, the piece fades in. The hero's night (`.hero-overlay`, at
`1 - --enter`) and moon (`.hero-moon`) lift with the same clock.

**The night's foot.** As the hero's night lifts, its foot fades out over
the lowest 40% of the hero (`--night-foot`, a registered percentage in the
night's mask; `NIGHT_FOOT` in `Hero.tsx`): by GSAP on a desktop, in 2 s of
its 5.5 s lift; by `heroNightFoot` on a touch screen, in 1.2 s from the
start of the fade; with the clock, and with scripting off, alongside it.
Ended square at the hero's foot, a page scrolled while the night was
lifting showed it as a hard line over the paper below. While the night
holds it is whole, so it is the night a change of season falls to (below).
(Until 12 December 2026 it was square to the end.) The
lightbulb's nudge keeps the clock first in its `animation`, so the nudge
does not stop it (`seasons.css`).

**Scripting off.** `layout.tsx` puts `NO_SCRIPT_CSS` in a `<noscript>` at the
top of every page: `--enter` is 1 everywhere, and the home page's night and
moon run the opening's own timings in CSS.

**Starting again.** `SeasonNight.tsx` sets `data-night="restart"` on `<html>`
as the dusk begins, and `data-restart` on the night itself. `seasons.css`
fades the pieces out with the dusk (0.5 s, the dusk's length) and draws the
night as the hero's own overlay, gradient stop for stop. If the page is
somehow still there after the grace, day breaks and the pieces come back.

## Adding something that comes in by script

1. Put `data-entrance="motion"` or `data-entrance="desktop"` on its section
   (on the element itself if it is a single piece).
2. Put `data-enter=""` on each piece.
3. In its effect, return early unless
   `entrancePlays("<kind>", sectionRef.current)`.
4. Bring each piece in with `gsap.fromTo(el, { opacity: 0, ... }, { opacity: 1, ... })`.
   Never `gsap.from`: it animates *to* the value it reads, and a waiting
   piece reads 0, so it would animate from 0 to 0.

A home page section whose content simply rises as it scrolls into view does
steps 3 and 4 with one line: `useScrollEntrance(sectionRef, contentRef, RISE)`
(`src/lib/motion/use-scroll-entrance.ts`), as `Intro.tsx`, `HowWeWork.tsx` and
`UnderLeafSection.tsx` do.

`npm test` checks steps 1, 3 and 4 for every component (`entrance.test.ts`),
and `e2e/entrances.spec.ts` checks that no piece is still waiting for the
clock a second before it runs out.

## Small pieces set as they are reached

Below the fold, a small piece can have a CSS entrance of its own, played once
as it comes into view, on touch screens too: `useSeen(ref)`
(`src/lib/motion/use-seen.ts`) sets `data-seen="wait"` on the element when
script runs and `data-seen="in"` when it is reached; CSS hides its pieces
under `wait` and animates them in under `in`. With reduced motion or no script
the attribute is never set, so the piece is simply there: it needs no clock.
The home page's "Denot builds" list (`Intro.tsx`; globals.css, "What Denot
builds") and the footer's marks (`UnderLeafSection.tsx`) are set this way.
Both it and the book's corner lift (`Folio.tsx`) wait with `onceInView`
(`src/lib/motion/once-in-view.ts`), which reads every entry an observer hands
over: reading only the first misses a piece scrolled to as the page loads.
Not for what can be on screen at the first paint: that would show, go and
come back.

Once in, the "Denot builds" list is read to the visitor a line at a time:
`useReadingPace(ref)` (`src/lib/motion/use-reading-pace.ts`) puts one line in
full ink and the rest faint, and runs a pumpkin thread down the margin to the
foot of that line, moving on every 2.4 seconds while the list is on screen
and the tab is open, from the last line back to the first. A line under the
mouse (or tapped) is read at once and held until the pointer leaves the list.
On a phone (narrower than 768 px, `READ_BY_SCROLL`) the page's own scroll
reads it instead, and nothing moves while the visitor does not: a reading
line across the middle of the window (`READ_AT`) is the thread's tip, which
follows it down the margin pixel for pixel, with no easing after it, and the
line it is on is in full ink (each line reaching halfway across the gap to
the next). Before the list reaches the reading line its first line is read
and the thread has not begun; once the list has passed it, the last line is
read with the whole thread. A tap holds nothing there. It listens to the
scroll only while the list is on screen and measures once a frame; a phone
turned, or a window narrowed past a phone's width, reads it the other way.
(Until 12 December 2026 a phone read it at the pace too, on a clock of its
own while the visitor scrolled past.)
It sets `data-pace` (`""` at the pace, `"scroll"` by the scroll) and
`--thread` on the list and `data-read` ("past", "now", "next") on each
line; CSS does the rest. With reduced motion, no script or a single line
it sets nothing: every line is in full ink, with the whole thread.

The footer's marks move as the link-in-bio page's do ([links.md](links.md)):
a press drops a ring of ink with the same `dropRipple`
(`src/lib/motion/ripple.ts`). `e2e/flourishes.spec.ts` checks both pieces,
and `use-reading-pace.test.tsx` the reading pace's every turn and the phone's
reading by the scroll.

## Where the code is

| | |
|---|---|
| `src/lib/motion/entrance.ts` | The kinds and their conditions, `entrancePlays`, the clock's timings, `NO_SCRIPT_CSS` |
| `src/lib/motion/use-scroll-entrance.ts` | The home page's sections rising into view: one hook, which asks `entrancePlays("desktop")` |
| `src/lib/motion/use-seen.ts`, `once-in-view.ts` | Small pieces set once as they are reached |
| `src/lib/motion/use-reading-pace.ts` | The "Denot builds" list read a line at a time, with its thread |
| `src/app/globals.css`, "Entrances" | `--enter`, the clock, the rules that hide each kind's pieces; the hero's night and moon with reduced motion |
| `src/app/layout.tsx` | The `<noscript>` |
| `src/app/seasons.css` | The night when the page starts again; the lightbulb's nudge |
| `src/components/season/SeasonNight.tsx` | `data-night="restart"` and `data-restart` |
| `Hero.tsx`, `Nav.tsx`, `TitleFlight.tsx`, `season/FestiveButton.tsx`, `Reveal.tsx`, `Intro.tsx`, `HowWeWork.tsx`, `UnderLeafSection.tsx` | The entrances |

## Tests

- `src/lib/motion/entrance.test.ts` (`npm test`): the stylesheet hides each
  kind under exactly `ENTRANCE`'s conditions; the clock, and the lightbulb
  keeping it through its nudge; the night and moon lifting with it; no
  inline clip on the line above the title that only script could undo; every
  `data-entrance` names a known kind, and its component (or the hook it rises by) asks `entrancePlays`
  for that kind and never uses `gsap.from`; the `<noscript>` and what it
  holds; no night with reduced motion; the night the page starts again on
  matching the hero's, and the pieces fading with the dusk; `entrancePlays`
  itself.
- `e2e/entrances.spec.ts` (`npm run test:e2e`) records, on every frame from
  the first paint, how visible each piece is (its own opacity times every
  ancestor's), and fails if any piece is visible on its first frame or ever
  falls back after rising. It covers the home page and `/about` with a mouse
  and on a phone, a page opened part way down, the home page starting again
  in a new season (the dusk's last frame matches the new page's first, and
  holds no pieces), reduced motion, script that never comes, script that
  comes after the clock, and scripting off. Run against the code before
  entrances, it fails on every first load with the flash it was written for
  (`h2 "AppCraft for the strange" fell from 1 to 0`).
- `e2e/entrances.spec.ts`, "the home page's layout": at 390, 700 and 1280 px
  wide, the hero, the intro, Selected Works and the "How we work" band are
  each as tall with scripting off (the first paint) as with it, once React
  has taken the page over. Run against the code before, it fails at 390 and
  700 px (`#work` 116 px shorter with script).

### Pressing a piece in a test

A piece waiting to rise is unseen but keeps its box, so Playwright counts it
visible and will press it; the rise then carries it 30 px down and back, and
a press aimed a moment before lands on whatever was under it (the Work
page's "case study" once missed its button this way in CI, and nothing
happened). In an end-to-end test, wait with `risen(locator)`
(`e2e/support/settle.ts`) before pressing anything on an inside page: it
scrolls the piece into view and waits until every entrance around it is at
full ink and in its place, as a visitor would. It returns at once where
nothing rises (a touch screen, reduced motion). Not with the page's clock
installed, which holds the rise still.

## Troubleshooting

**A piece shows, goes and comes back.** It is drawn visible: it has no
`data-enter`, or its `data-entrance` kind is wrong for where it plays. The
e2e test names it.

**A piece only appears after 8 seconds.** CSS hid it and no script took it
over: its effect does not call `entrancePlays` for the right element, or
does not set the piece's opacity itself. The e2e test lists pieces still
waiting for the clock.

**The page jumps as it loads, on a phone.** Something above what the
visitor is reading changes size once script runs: usually a style chosen
from `window.innerWidth` in an effect. Move it to CSS under
`@media (max-width: 767px)`. The layout e2e test names the section.

**A piece never animates in, but is there.** `entrancePlays` said no: motion
is reduced, the kind is `desktop` on a touch screen, or script came after the
clock. All three are meant.
