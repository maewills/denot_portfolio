# The title's flight

On the home page's first scroll, the big title in the hero shrinks and travels
up into the nav, where it becomes the logo. Scrolling back plays it in reverse.

## How it works

Neither the real `<h1>` nor the real nav logo moves, so headings, links and
screen readers are untouched. A third, decorative copy does the flying.

| Part | File | Job |
| --- | --- | --- |
| The sums | `src/lib/motion/title-flight.ts` | `flightProgress` turns scroll into 0–1 over 55% of a screen (`FLIGHT_SPAN`); `flightAt` gives the copy's place, scale, letter-spacing, weight and optical size between the heading and the logo |
| The copy | `src/components/home/TitleFlight.tsx` | Mounted by `Hero.tsx`. Measures `[data-hero-title]` and `[data-nav-logo]` on every scrolled frame, moves the copy from wherever the page has carried the heading (never higher than the nav) to the logo, and sets `data-title` on `<html>` |
| The hand-offs | `src/app/globals.css`, "The first scroll" | Which of the three is showing |

The optical size is Fraunces's `opsz` axis, which the site loads with the
font (`src/app/fonts.ts`).

While the phone menu is open (`data-menu="open"` on `<html>`, [nav.md](nav.md)),
the logo shows in the bar whatever `data-title` says, and the flying copy is
hidden: the menu's sheet covers the hero.

`data-title` on `<html>`:

| Value | Heading | Flying copy | Nav logo |
| --- | --- | --- | --- |
| `resting` (top of the page) | shown | hidden | hidden, and `inert` |
| `flying` | invisible, still read out | shown | hidden, and `inert` |
| `landed` | scrolled away | hidden | shown |
| not set | shown | none | shown |

The attribute is not set on other pages, with "reduce motion" on, with
scripting off, or when script arrives so late that the page has already shown
its pieces without it (docs/entrances.md), so the logo is in the nav by
default. The flight also waits for the intro to finish revealing the title.

Until script sets the attribute, the home page's logo is unseen from the very
first paint (`data-enter="flight"`, globals.css, "Entrances"): the title is
its entrance, so it is never drawn in the nav first and then taken away.

## On a phone

Three things keep it steady on a touch screen:

- **It waits for the intro once.** A touch screen's intro fades the heading
  in as a whole (`Hero.tsx`), not letter by letter. Once it has been seen
  whole, the flight no longer asks: its own hiding of the heading is not the
  intro hiding it again. (Asking every frame threw the flight back to the
  start whenever the heading was hidden, so the title flickered between the
  heading and the flying copy all the way up.)
- **Nothing fades behind the scroll.** The heading hides at once as the
  flight starts, and the line above it clears in step with the scroll
  (`transition: none` in globals.css). The touch intro also takes its fades
  off each part once it is in place, so nothing trails a second behind.
- **The screen's height is the page's.** The flight is spread over 55% of
  the root's own height (`clientHeight`), not `innerHeight`, which grows as
  Safari's toolbar slides away mid-scroll and would throw the title back.

On other pages the nav's logo drops into place as the page opens. On the home
page it has no entrance of its own (`Nav.tsx`): the title flying in is its
entrance, and the flight needs it standing still. A logo still sliding in
when the visitor scrolls would move the spot the title lands on.

The words come from the existing `hero.title` slot; `nav.logo` should say the
same word, since one becomes the other.

## Changing it

- Longer or shorter flight: `FLIGHT_SPAN`.
- The line above the title fades as the title rises through it
  (`.hero-prehead`, by `--title-p`).

Tests: `src/lib/motion/title-flight.test.ts`, `src/components/home/TitleFlight.test.tsx`,
`e2e/title-flight.spec.ts` (on a desktop, a phone-sized window and a touch
phone; and on a touch phone, scrolled 6 px at a time, flying at every step,
the heading hidden at once, the line above in step, the copy only ever rising
and shrinking, and standing still as the toolbar slides away).
