# The nav

The bar along the top of every page but the link-in-bio page: the logo,
four links (Intro, Work, About, Field Notes), and the season picker. On a
phone the links and the picker are in a menu behind a button.

Festive is not in the nav. It is the party guest in the bottom right-hand
corner ([seasons.md](seasons.md)).

## On a desktop

The bar is three columns, the outer two of equal width, so the four links
in the middle one sit at the very centre of the page whatever the logo and
the picker measure. Where the window is too narrow for that, the outer
columns give way rather than overlap.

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
- **Season,** a short way under the chapters (not pushed down to the foot
  of the screen): a **Season** label in the same style, ruled off as
  Contents is (the same solid rule, the same distance under it), then the
  season picker, its row closed with a dotted rule as a chapter's is.
  Choosing a season leaves the menu open, so the change can be seen (on the
  home page the page starts again, as it always does).
- It fits a phone's screen without scrolling, down to an iPhone SE (on a
  short screen the chapters and the picker sit closer). On a phone held
  sideways the sheet scrolls within itself.

While it is open:

- **The page holds still beneath it.** It does not scroll, and everything
  outside the nav is inert: no finger, wheel or Tab key reaches it
  (`holdPage()` in `src/lib/page-hold.ts`, which also stops the desktop's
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
`nav.menu.close`, `nav.menu.contents` and `nav.season.label`
([site-copy.md](site-copy.md)).

## Where the code is

| File | What |
|---|---|
| `src/components/Nav.tsx` | The bar, the desktop links, the phone menu and its button |
| `src/components/nav-links.ts` | The links, where each points from the page it is on, and which is current |
| `src/lib/page-hold.ts` | Holding the page still and out of reach under the sheet |
| `src/app/globals.css`, "The phone menu" | The sheet, the contents page, and what `data-menu` changes |
| `src/components/season/SeasonControls.tsx` | The season picker, in the bar and at the menu's foot |

## Tests

- `npm test`: `src/components/Nav.test.tsx` (the links as served on every
  page, whatever path the server is given; the menu's chapters and corners,
  the page it holds and lets go, Escape and focus), `src/lib/page-hold.test.ts`.
- `npm run test:e2e`: `e2e/site-pages.spec.ts`, "the nav" (the links at the
  centre from 1024 to 1920 px, nothing overlapping at 768 px) and "the
  phone menu" (one sheet with the bar, to the foot of the screen; the
  chapters, their numbers and size; the picker under them, on screen; at
  390 x 844, 375 x 667 and 320 x 568, every part on the logo's left edge,
  Season 40 px under the chapters (28 px on a short phone) with the same
  rules as Contents, a sprig 10 px into each corner and nothing touching
  them, no scrolling, the paper running on below; the page held still and
  out of reach, and given back where it was; Escape and Tab; the
  cookie pop-up; the home page's logo and its Intro link; closing at
  desktop width; a phone held sideways).
