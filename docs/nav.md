# The nav

The bar along the top of every page but the link-in-bio page: the logo,
four links (Intro, Work, About, Field Notes), and the season picker. On a
phone the links are in a menu behind a button, and the picker stays in the
bar, in its middle.

Festive is not in the nav. It is the lightbulb in the bottom right-hand
corner ([seasons.md](seasons.md)), in a landmark of its own.

Before the nav, first in the page, is the skip link: out of sight until
the keyboard reaches it, it goes past the nav to the page
([accessibility.md](accessibility.md)).

## On a desktop

The bar is three columns, the outer two of equal width, so the four links
in the middle one sit at the very centre of the page whatever the logo and
the picker measure. Where the window is too narrow for that, the outer
columns give way rather than overlap.

## On a phone: the bar

The logo on the left, the season picker in the middle, the menu button on
the right. The bar keeps the desktop's three columns, the outer two of
equal width, and the picker takes the middle one, so it sits at the centre
of the screen, and the opening bookmark hangs from it there
([seasons.md](seasons.md)), on the narrowest phones (320 px) too. On a
phone the picker is one glyph, the season shown, a round 44 px button a
thumb can find, with four dots under it; each tap turns it on to the next
season, chosen once a ring has closed round it (`SeasonControls.tsx`;
[seasons.md](seasons.md), "What a visitor sees"). So a season is a tap or
two away, with no menu to open first. It stays in the bar while the menu is
open. (Until 11 December 2026 it was the desktop's four glyphs in a pill,
each a radio run to 44 px tall; that was more than the bar needed.)

Once the page has scrolled, or while the menu is open, the bar has its
paper and says so (`data-paper` on the nav); the picker then takes the
bar's paper too (`seasons.css`), so the home page's title, rising into the
logo behind it, passes cleanly under it ([title-flight.md](title-flight.md)).
Until 11 December 2026 the picker sat at the right, just left of the menu
button.

## On a phone: the menu

The menu button opens one sheet with the bar above it, laid out as a book's
contents page, everything on it set to the left, in line with the logo (a
phone's menus are, as a rule; nothing on it is centred):

- **One sheet.** While it is open the bar takes the sheet's paper and loses
  its shadow, and the sheet runs from the bar to the foot of the screen, so
  nothing of the page shows round it. The paper runs on below the sheet, out
  of sight, because Safari on an iPhone draws the page under its floating
  toolbar, below where a fixed sheet ends.
- **Floral corners.** The site's corner sprig in each of the four corners,
  in the season's ink, as on the opening bookmark. Nothing on the page
  touches them: the page starts below the top two and ends above the bottom
  two.
- **Contents.** A **Contents** label as the site labels its sections (a
  fleuron, then the words), then the four links as chapters, in Fraunces,
  numbered I to IV in a column of their own, a dotted rule between them.
  The page the reader is on has its number in the season's ink and its
  title underlined in pencil.
- **No picker.** The season picker is in the bar above the sheet, and
  stays usable there. Choosing a season with the menu open leaves the menu
  open, so the change can be seen (on the home page the page starts again,
  as it always does).
- It fits a phone's screen without scrolling, down to an iPhone SE (on a
  short screen the chapters sit closer). On a phone held sideways the sheet
  scrolls within itself.

While it is open:

- **The page holds still beneath it.** It does not scroll, and everything
  outside the nav is inert: no finger, wheel or Tab key reaches it
  (`holdPage()` in `src/lib/motion/page-hold.ts`, which also stops the desktop's
  smooth scroller). Closing it gives the page back where it was.
- **Escape closes it** and hands the keyboard back to the menu button. So
  does choosing a chapter, and the window growing wide enough for the
  desktop nav.
- **The cookie pop-up waits.** If it is showing, it is hidden until the
  menu closes, rather than lying over the sheet.
- **On the home page the logo is in the bar** even before the hero's title
  has flown up to it ([title-flight.md](title-flight.md)).
- `<html>` carries `data-menu="open"`, which the styles above key on.

The words are Site Copy slots: `nav.links.*`, `nav.menu.open`,
`nav.menu.close`, `nav.menu.contents`, `nav.season.label` (the
picker's name, read out by a screen reader) and `nav.season.turn` (the
phone's one glyph's name, "Season: {season}. Tap for {next}")
([site-copy.md](site-copy.md)).

## Where the code is

| File | What |
|---|---|
| `src/components/chrome/Nav.tsx` | The bar, the desktop links, the phone menu and its button |
| `src/components/chrome/nav-links.ts` | The links, where each points from the page it is on, and which is current |
| `src/lib/motion/page-hold.ts` | Holding the page still and out of reach under the sheet |
| `src/app/globals.css`, "The phone menu" | The sheet, the contents page, and what `data-menu` changes |
| `src/components/season/SeasonControls.tsx` | The season picker, in the bar at every width: four bare glyphs on a desktop, one tapped through on a phone |

## Tests

- `npm test`: `src/components/chrome/Nav.test.tsx` (the links as served on every
  page, whatever path the server is given; the menu's chapters and corners,
  the one picker in the bar and none on the sheet, the page it holds and
  lets go, Escape and focus), `src/lib/motion/page-hold.test.ts`.
- `npm run test:e2e`: `e2e/site-pages.spec.ts`, "the nav" (the links at the
  centre from 1024 to 1920 px, nothing overlapping at 768 px) and "the
  phone menu" (one sheet with the bar, to the foot of the screen; the
  chapters, their numbers and size; no picker on it; the picker in the bar
  at 390 x 844, 375 x 667, 320 x 568 and 740 x 360, on the menu button's
  middle line, at the centre of the screen (within 1 px, at 320 too), at
  least 16 px from the logo and from the menu button's lines, one 44 px
  glyph with its dots in the bar and none of the desktop's radios drawn,
  and tapping through to a season changing it with the menu closed and
  open; at 390 x 844, 375 x 667 and 320 x 568, every part on
  the logo's left edge, Contents's rules, a sprig 10 px into each corner
  and nothing touching them, no scrolling, the paper running on below; the
  page held still and out of reach, and given back where it was; Escape
  and Tab; the cookie pop-up; the home page's logo and its Intro link;
  closing at desktop width; a phone held sideways).
