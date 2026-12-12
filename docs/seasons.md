# Seasons

**denot.app opens in autumn.** That is the site as it was drawn: its
colours, its night-to-day opening, its moon and its falling leaves, and a
visitor who never touches the seasons sees it that way for good. **Once they
do** (the bookmark's **Update season?** switch, or the season picker in the
nav), **the seasons are on**: every visit after that opens in the season
outside their window and turns with the calendar. A season picked in the
picker that is not the one outside is a preview, for that visit only
([Previewing, and following the seasons](#previewing-and-following-the-seasons)).
Festive decorations are switched on and off by a lightbulb in the corner.

- [What a visitor sees](#what-a-visitor-sees)
- [Previewing, and following the seasons](#previewing-and-following-the-seasons)
- [The rule: autumn never changes](#the-rule-autumn-never-changes)
- [What each season changes](#what-each-season-changes)
- [Change a season's colours](#change-a-seasons-colours)
- [Add your own artwork](#add-your-own-artwork)
- [Change the words](#change-the-words)
- [How it works](#how-it-works)
- [Where the code is](#where-the-code-is)
- [Tests](#tests)
- [Troubleshooting](#troubleshooting)

## What a visitor sees

1. **The site opens in autumn**, whatever the date. Nothing about the opening
   is different from before seasons existed.
2. **Outside autumn, once the opening has finished** (and the cookie banner
   has been answered), a leaf flies to the season picker in the nav (1 s,
   `FLIGHT_MS`), the picker pulses (0.3 s, `PING_BEFORE_MS`), and a
   **paper bookmark** unrolls beneath it. It only comes to ask: while the
   season outside is autumn (by the visitor's clock and hemisphere) there is
   nothing to ask, so there is no leaf and no bookmark, and nothing is
   marked as asked; the same browser gets it on its first visit in winter.
   Nor does it come to a visitor who has turned the seasons on already
   (`bookmarkDue()` in `storage.ts`). Like a real bookmark its ribbon is
   sewn in at the very top of the page, under a stitched headband, and runs
   behind the picker, which holds it like a clasp (a band of the same slip
   paper while the bookmark is out); the sheet hangs just below the nav bar
   and swings from the top as it settles, on a phone as on a desktop (the
   picker is in the bar at every width; on a phone it sits in the middle of
   the bar, so the bookmark hangs at the centre of the screen,
   [nav.md](nav.md)). It unrolls as paper does: the sheet itself keeps
   still while the roll travels down it, uncovering it from the top, and
   rolls up the same way in reverse. Only `transform` and `opacity` move
   (the window over the sheet goes down as the sheet inside goes up by as
   much), which the browser plays on its compositor, so it runs smooth on a
   phone even while the page is busy; until 11 December 2026 it was an
   animated clip under the card's shadow, which the page had to redraw each
   frame. While it is out it hangs over everything in the bar's layer: the
   home page's title, rising into the logo, passes under it
   ([title-flight.md](title-flight.md)). The sheet is printed like the
   rest of the site (the slip paper of the cookie pop-up, a double rule, the
   floral corners and swash in pumpkin), and asks one
   thing, centred under its swash: **Update season?**, and below it a
   switch to the season outside their window
   (by their own clock, and their hemisphere from their time zone). It does
   not ask about Festive: that is the lightbulb in the corner, an easter egg
   (point 3).

   **Changing season answers it**, with its switch or the picker (its
   clasp): it rolls up as night falls, its switch showing the choice, and
   the page that starts again in the new season (point 4) does not bring it
   back. It has no button to put it away: answering it or browsing on
   does. Escape puts it away too, at once, and the keyboard goes back to
   the picker. A visitor who goes on browsing instead of answering it does
   not have to, but it is never snatched away: **it stays out for at least
   8 s whatever they do** (`STAY_MS`), and after that **rolls back up on
   their third action on the page** (`ROLL_UP_ON_ACTION`): a scroll (of
   more than 48 px either way), a click elsewhere, or Tab taking the focus
   out of it. What runs together is one action (no pause of 0.4 s,
   `ACTION_GAP_MS`): a turn of the wheel and the glide it sets going, a
   flick on a phone, a click and the focus or scroll it brings. A touch
   that starts a swipe is the swipe, not a click. Actions taken before the
   8 s are up count, but it waits for one after them, so **it never goes
   by itself while the visitor keeps still**: they may be reading it, or
   taking their time. Nothing done on the bookmark itself or on the picker
   (its clasp) counts. It rolls up into the top of the page, the reverse of
   unrolling (put away with Escape while still unrolling, it turns round
   where it is), and the focus stays where they took it (see
   [Why 8 seconds and three actions](#why-8-seconds-and-three-actions)).
   Going to another page, reloading or closing the tab leaves it behind. However it goes, it
   is put away for good: it is shown once per browser, on the home page
   only. The one exception: if its page goes within 5 s of it coming out
   (`READ_MS`), before it can have been read, whatever took the page, it
   drops again on the next page load, once; taken away unread a second
   time, it is put away for good, so nothing can keep bringing it back. It takes the keyboard's focus itself (so
   a screen reader reads it out), unless the visitor is already somewhere
   else; if that somewhere leaves the page while it is out (the consent
   banner's button, pressed as it drops), the focus comes to it rather
   than to nowhere; Tab then goes to its switch, whose focus
   ring is the site's pumpkin ring drawn round the switch's track; Tab on
   out of it is an action like any other.
3. **The picker stays in the nav** (leaf, snowflake, blossom, sun), drawn
   two ways (`SeasonControls.tsx`, `src/lib/season/picker.ts`):
   - **On a desktop, the four glyphs, bare.** No pill and no disc: the
     season shown is drawn in its own deep colour (`--season-deep`) with a
     dot of its accent under it, and the others are quiet (ash, at 62%).
     Under the pointer a glyph lifts 2 px, darkens and says its name below
     it, in small spaced capitals on a slip of paper (`.season-tip`); the
     keyboard's focus does the same, with the site's pumpkin ring. Each is
     a radio, 30 px wide and 44 tall. Choose one and the dot runs to it.
   - **On a phone, one glyph** in the middle of the bar ([nav.md](nav.md)),
     the season shown, in its deep colour: a round 44 px button. Each tap
     turns it on to the next season (autumn, winter, spring, summer, and
     round), the new glyph turning in as the old one turns away; four dots
     under it say which of the four it shows. The season is chosen as soon
     as the glyph has turned (`TURN_HOLD_MS`, 0.5 s, about as long as its
     0.38 s turn), with nothing drawn round it to wait out. A quick second
     tap is in time and starts the wait again, so a visitor passing winter
     on the way to spring changes the season once, to spring; tapped all the way round,
     back to the season shown, there is nothing to choose. A screen reader
     hears it as "Season: Autumn. Tap for Winter" (`nav.season.turn`) and
     is told each new season as it is tapped. (Until 12 December 2026 a
     ring of the season's accent closed round the glyph over 1.4 s before
     its season was chosen; every tap felt slow.)
   - **Its invite.** So that a visitor who has never used it sees it is
     there to be used, and not decoration, it shows itself off once the
     opening is over (`INVITE_AFTER_MS`, the 5.6 s the bookmark's leaf
     waits too, and after the cookie banner has been answered): on a
     desktop each glyph lifts and darkens in turn, left to right, the dot
     running under it, and the dot goes home; on a phone two fine rings of
     the season's accent spread from the glyph as it turns through the
     three seasons a tap would bring and back home. About a second
     (`INVITE_STEPS` of `INVITE_STEP_MS`, 260 ms); it changes nothing.
     It plays on the first three page loads at most (`INVITE_TIMES`,
     counted in `denot-season-invited`), and never once the visitor has
     changed season, never on a load the bookmark drops on (its leaf and
     the picker's pulse invite them then: on the home page, while it is
     due), never in a tab no one is looking at (it waits for them to come
     back), and never with reduced motion. A visitor who finds the picker
     first (a pointer over it or on it, or the keyboard's focus in it) is
     not shown it, then or ever (`inviteDue`, `markPickerFound` in
     `storage.ts`; `use-season-invite.ts`).
   **Festive** is an easter egg, and not in the nav: a lightbulb (an Edison
   bulb, amber glass and a looped filament, `public/festive/lightbulb.png`),
   small, in the bottom right-hand corner of the home page, where a chat helper
   usually sits (`FestiveButton.tsx`). It is on the home page only, because
   that is where the Festive pieces are; no other page has it (`Nav.tsx`
   draws it when the home page says it is home). Replace the PNG (square, transparent,
   at least 96 px) to change the drawing; nothing else needs to change. It
   is a switch with no words of its own; its tooltip names what the season
   brings out (in autumn, "Eyes, jack-o'-lanterns and a bat"). Off, the bulb is dim.
   Turned on, it flickers alight, a warm glow with the season's colour
   round its edge comes up behind it, and it throws off eight four-point
   sparkles, up and to the left: a gold, a pale gold and the season's
   colour. Once a visitor has **scrolled past the storybook** (the home
   page's Selected Works book, marked `data-festive-nudge`), the bulb
   pulses twice, a ring of the season's colour going out from it each
   time: once a page, only while Festive is off. No flicker, no sparkles
   and no pulse with reduced motion. While the phone menu is open the bulb
   is under it, out of reach.
4. **A change of season passes through night**: dusk falls, the moon shows,
   the season swaps under the dark, day breaks. It is never a colour fade.
   **On the home page the page starts again**: at full dark it reloads at
   the very top, in the new season, and the hero's opening (which starts in
   the night) plays again as the day breaking. The reload cannot be seen:
   the page's own pieces (its words, the nav, the lightbulb, the cookie
   pop-up) go with the day, and the dusk falls to exactly the night the
   page opens on, so the last frame before the reload and the first after
   it are the same landscape under the same night ([entrances.md](entrances.md)).
   Everywhere else the season
   swaps in place and the visitor stays where they are. Festive never
   reloads anything.

## Previewing, and following the seasons

Everyone starts in autumn, and **a visitor who never touches the seasons
stays in autumn for good**: the bookmark ignored, put away or never seen
changes nothing. **Changing season once turns the seasons on**: the
bookmark's switch, or any change of season with the picker (to the season
outside or to any other). From then on every visit opens in **the season
outside their window**, turning as the seasons do (`seasonToShow()` in
`season.ts`). A season picked in the picker that is not the one outside is a
**preview**: it is shown for the rest of that visit, and never saved.

| Visitor | Sees |
|---|---|
| Never changed season (the bookmark ignored, put away or never seen) | Autumn, always |
| Turned the seasons on, not previewing | The season outside: their own clock, their hemisphere from their time zone |
| Previewing | The season they picked, until the visit ends |

For example, a visitor in London who first comes on 10 December:

| They | Then | Sees |
|---|---|---|
| ignore the bookmark | come back on 1 March | autumn |
| turn its switch on | come back on 1 March | winter now; spring on 1 March, summer from June |
| pick summer in the picker, for fun | go on to Field Notes, reload | summer: the preview holds for the visit |
| pick summer in the picker | come back tomorrow | winter: the preview was for that visit; the seasons are on |
| pick summer, then winter | | winter, and no preview: picking the season outside ends one |
| pick summer in Sydney | come back on 1 March | autumn: their own hemisphere's season |

- **A visit ends** when the tab is closed, or after **30 minutes away from
  it** (`VISIT_GAP_MS`, the gap after which PostHog starts a new session).
  While the page is on screen the preview holds however long they read. A
  reload, another page of the site, or the tab brought back from the
  background within 30 minutes are the same visit.
- **The seasons stay on.** There is no way back to "autumn for good":
  picking autumn after that is a preview like any other.
- **Seasons are by the month**, the meteorological ones the bookmark names
  (December to February is winter in the north and summer in the south), on
  the visitor's own clock, with their hemisphere from their time zone.
- **Other tabs**: turning the seasons on moves the site's other open tabs to
  the season outside at once, unless they are previewing. A preview is the
  tab's own (`sessionStorage`).
- **Festive is unchanged**: on stays on, and shows what the season brings
  out.
- **A page left open as the season turns** (a tab kept for days, or one the
  browser brings back from its back/forward cache) moves on when the visitor
  comes back to it, quietly, with no night (`SeasonKeeper`); and a preview
  left for more than 30 minutes gives way to the season outside the same
  way. Every page that loads is right from its first paint (the boot
  script).
- **Essential cookies only makes no difference.** The 30 minutes are
  measured by the site itself, in the tab's own storage, not by PostHog or
  a cookie, and saying no to analytics clears only PostHog's keys
  (`posthog-storage.ts`), never these. Without consent no `season_changed`
  is sent; that is all.
- **Choices saved before previews** (3 to 11 December 2026: a season's
  name in `denot-season`, with or without `denot-season-month`) count as
  the seasons turned on: those browsers see the season outside from their
  next load. The month is read by nothing, and goes on their next change of
  season.

### Why 8 seconds and three actions

It had rolled up at the first scroll or click, which came too soon: in
PostHog, of the bookmarks rolled up by scrolling (December 2026, a small
sample), half went within 4.7 s of coming out and a quarter within 1.3 s,
before the sheet had even finished unrolling. On a phone it was worse: the
touch that starts a swipe counted as a click away.

- **8 s** (`STAY_MS`): the sheet unrolls and settles in 2.7 s, which leaves
  over five still seconds for its dozen words, two or three times what
  they take to read. Longer only holds it over the page for a visitor who
  is already scrolling on (on a phone it covers about 60% of the width);
  one who keeps still is not affected by this number at all.
- **The third action** (`ROLL_UP_ON_ACTION`): one or two can be a glance
  at what it covers, or a nudge to see it better; three in a row is
  browsing on.
- **0.4 s** (`ACTION_GAP_MS`): what a hand does as one movement, a wheel's
  notches or a flick and its glide, comes as many scroll events, so
  counting events would reach three in a split second. A pause between
  two scrolls, to read, is longer than that.

All four numbers are in `src/lib/season/bookmark-stay.ts`. Every
`season_prompt_closed` says how long it had been out (`out_ms`) and how
many actions the visitor had taken (`actions`), so the numbers can be
checked against how visitors really use it.

With "reduce motion" switched on in their system, the bookmark simply
appears, seasons swap at once (on the home page, the page starts again at
once, with no night), and nothing drifts or blinks. The home page then
opens in daylight, its words already there, with no night or moon over the
hero to lift.

Each season's night sky is near black (spring's is `#0B0C10`), never the
colour of its leaves; a test holds every night dark and never green. The
footer strip and the buttons keep the season's own colours.

## The rule: autumn never changes

No autumn colour and nothing in autumn's opening may differ from the site
before seasons. The code holds this three ways:

- Every colour that used to be written out is now a token whose autumn value
  is **that same literal**: `#8a3a05` became `var(--k-8a3a05)`, and
  `--k-8a3a05` is `#8a3a05`. Other seasons only ever *override* tokens.
- The opening (`Hero.tsx`, `MoonMinimal.tsx`), the leaves (`FallingLeaves.tsx`)
  and the leaf piles (`Footer.tsx`) are the same code, run only in autumn.
- Tests check it: `src/lib/season/tokens/tokens-css.test.ts` (every token's autumn
  value is its literal; no rule targets autumn) and `e2e/seasons-visit.spec.ts`
  (a first visit computes autumn's exact night sky, strip, slider and paper).

When you change anything seasonal, compare autumn against production before
shipping. The quickest check is the computed colours of every element on
every page, old build against new; they should not differ at all.

## What each season changes

| | Autumn | Winter | Spring | Summer |
|---|---|---|---|---|
| Paper | as today | `#E9EEF0`, a cold paper | `#F6EFE0` | `#F3E6CD` |
| Accent | as today | `#C84B43` | `#E57A6D` | `#E47E2C` |
| Deep | as today | `#263832` | `#588B54` | `#3A6B35` |
| Ink | as today | `#1C2428` | `#374636` | `#1E3320` |
| Night sky and footer strip | plum, as today | `#151D21` | `#16261C` | `#0E1621` |
| Nav bar, the browser's own bars and a phone's system bar | paper | `#F6FCFD` | paper | paper |
| Slider, on top (left) | orange, as today | `#C84B43` | `#E57A6D` | `#E47E2C` |
| Slider, background (right) | as today | `#263832` | `#374636` | `#1E3320` |
| Slider, its words | dark, as today | `#F6FCFD`, on the red deepened to `#AB2F2B` under them | dark, on `#E57A6D` itself; its title `#273423`, its small label `#192719` | dark, on `#E47E2C` itself; its small label `#152917` |
| The pictures | as painted | cold: greyed, with a blue cast | warmer greens | sunnier |
| Falling (two waves, then over) | leaves | snowballs and a few snowflakes (illustrated) | cherry blossom and loose petals (illustrated) | dandelion seeds (illustrated), rising for about 9 seconds |
| At the foot of the page | leaf piles | snow piles | blossom piles | grass and dandelions |
| **Festive** (off by default) | a pair of eyes in the hero's trees, glowing jack-o'-lanterns on the ground, a bat at the right edge | Christmas lights in the trees, blinking in a pattern | one tree in heavy blossom, lit from below as for yozakura, the trees round it glowing; small paper lanterns hung in the leaves; dew glittering, mostly in the grass | fireflies |

**Winter is one cold family.** Its paper, ink, nav bar and night sky share
the night's blue-grey hue, so nothing on the page reads aged or warm: every
paper, brown and gold of autumn's comes out blue-grey (a test holds every one
to it), and the pictures are graded cold. The red and the evergreen are the
only colours in it. The browser's bars (`THEME_COLOR`) and the canvas round
the page take the nav bar's colour, so on a phone the browser's toolbar, the
nav bar and the system bar at the foot of the screen (which Chrome on Android
paints from the canvas) are one colour.

**The slider is the owner's colour.** Its page (the panel on top, left of
the edge) is solid: the season's `sliderAfter` exactly, so the dark world
under it never shows through to muddy it. Under the page's words, the whole
height of the page, lies the wash (the colour itself; autumn's `#F69654`;
or, for light words, the colour deepened), and it eases into the panel's
colour towards the edge. The world's great letters ("Building worlds to
lose yourself in") show through the page as a ghost in the paper's colour:
at a tenth of their strength under the words, so they never get in the way
of reading, rising to two thirds a hand's width (14rem) past them, so beside
the words they read as clearly as on the world itself. Where the words end
is measured (`src/components/home/use-words-end.ts`): on a wide screen the words take far less
than their column may, and the letters come up right beside them. All of it
is `.after` and `.ghost` in `src/components/home/BeforeAfterSlider.module.css`.

**The page's words stand clear of the ground.** The season's ground rises
over the foot of the panel, and its piles are drawn a share of the page wide,
so it rises higher the wider the window: under the words, at most autumn's
tallest pile, `15.8vw - 40px` on a desktop (but never less than 124 px, for
autumn's loose leaves on a narrow one) and `31.6vw - 50px` on a phone
(`--ground-rise`). The words are centred between the corner's flower (they
start 16 px below it) and the ground (they end 16 px above it). Where a short
window has no room for both, as a laptop's often has not (1280 x 720, 1440 x
700), the panel grows past the window's height as far as the words need, and
no further: how tall they are is measured (`use-words-end.ts`, which sets
`--words-height` on the section), and in a window of usual height (1440 x
900, 1920 x 1080) the panel is the window's height, as before. A unit test
(`slider-ground.test.tsx`) works the ground's height out from the pictures'
own pixels, as the footer draws them under the words, at every width from
320 px to 2560 px; e2e tests compare a picture of every line of the words
with one with the ground hidden, in every season, in eight windows short and
tall. Until 10 December 2026 the words were simply centred in the window,
lifted 40 px by a margin under the last line, with a second flourish under
the "If you..." lines; in a laptop's window the ground covered the last
line, "Denot is where that kind of work gets built." The second flourish is
gone, and one stands between the lead and the "If you..." lines.

Every word on it reads to WCAG AA (4.5:1) over the wash and over a ghost
letter alike, the big title included. In spring and summer the words stay
dark, as in autumn; the title keeps the season's dark brown and the small
label the slider's other colour, each darkened only as far as it needs
(spring's label, its ink `#374636`, would read 3.1:1 on its coral). Winter's
red is too dark for dark words (about 3.5:1), so its slider sets every word
and ornament in snow white (`sliderInk`), and its wash is the same red
deepened just far enough for them, ghost letters and all: 5.4:1 for the
words, 4.6:1 for the small label. The colours are worked out by
`sliderPanel` in `src/lib/season/tokens/palette.ts`, which counts the ghost
under the words at the strength the stylesheet draws it (`GHOST_UNDER_WORDS`,
`--ghost-under`; a test holds the two together).

Before 10 December 2026 the page was the colour at 70% over the dark world,
so it read brown wherever the wash was not (autumn's `#FF9245` showed as
`#C17242`), and the wash was a box round the words, fading out at its top
and foot, that stopped well short of the edge on a wide screen. Before 4
December every season's wash was autumn's light orange taken to the
season's hue, a lighter cousin that turned winter's panel pink and spring's
and summer's pale.

**What falls stops.** Leaves, snow and blossom fall in two waves: every
piece falls twice, then is gone. The leaves are over in about 30 to 37
seconds; snow and blossom fall at many speeds, so whatever is still falling
at 40 seconds fades away then. Summer's dandelion seeds rise for about 9
seconds, then fade. The clock only runs while the tab is in view, so a page
opened in a background tab still gets its waves. (`src/lib/season/scene/drift.ts`)

The link-in-bio page ([links.md](links.md)) has no nav and no pile, but its
landscape takes the season's grade like the "How we work" band, and the
season's own pieces drift through it: the site's watercolour leaves, snow,
blossom, or seeds rising. Two falls each, then gone.

Festive pieces live **inside the landscape illustrations** (the hero and the
"How we work" band), as if the trees were lit from behind. Nothing is hung
from the nav or added to the footer.

Autumn's **eyes** are one pair, in the hero's trees just under the nav's
Field Notes link: two slanted almonds with slit pupils that open, glance
about, blink and close, in a warm glow. The band has none. Their place is
the `eyes` list of each landscape in `src/lib/season/scene/scenery.ts`
(`[x, y, radius in px at desktop]`); add a pair there to bring more back.

Autumn has two illustrated pieces as well as its eyes:

- **Pumpkins** sit on the ground of each landscape. Their places are the
  `pumpkins` list of each landscape in `src/lib/season/scene/scenery.ts`:
  `[x, y of the base, height, 1 to face the other way]`, all as fractions of
  the picture, so they hold their spot on the grass at any screen size. Keep
  them clear of the words and the stamps; a phone shows only the middle third
  of the hero (x from 0.33 to 0.67). Keep them few: three pumpkins in the
  hero, two in the band.
  Each is a jack-o'-lantern, lit by a candle inside: its eyes, nose and
  smile burn white-gold at the heart and orange at the edges with a soft
  bloom round them (`pumpkin-glow.webp`, laid exactly over the pumpkin and
  flipped with it), the air round it is warm and a pool of light lies on the
  ground before it. Face and light flicker together as a flame does,
  unevenly and never going out (`season-candle` in `seasons.css`), each
  pumpkin on its own cycle (`CANDLE_CYCLE`, 2.6 to 4.4 seconds), so no two
  flicker together. With reduced motion they stay lit, steady.
- **The bat** hangs from a branch that reaches in from the right edge of the
  screen on the home page and stays there as the page scrolls
  (`src/components/season/FestiveBat.tsx`, `.season-bat` in `seasons.css`). It
  slides in after the opening scene, sways gently, takes no clicks, and holds
  still under reduced motion.

To replace either picture, save the new one as
`art/seasons/autumn/pumpkin.png` or `bat.png` (transparent PNG) and run
`python3 scripts/festive-sprites.py`, which keeps the largest piece on the
sheet, trims it and writes the WebP to `public/seasons/autumn/`. It then
lights the pumpkin: it finds the eyes, nose and smile (the four dark marks
of a modest size in the middle of the face; it stops if it finds any other
number, so a new pumpkin with a different face needs that rule looked at)
and writes `pumpkin-glow.webp` at the same size. If the proportions change,
copy the printed size into `PUMPKIN_ART`, `PUMPKIN_GLOW_ART` or `BAT_ART`
in `scenery.ts`. It needs `numpy`, `Pillow` and `scipy`.

Winter's **Christmas lights** blink in a pattern, as a string of lights on
a controller does. The bulbs are loose in the trees, with no wire, and each
is wired to one of four circuits in turn from left to right, so every
circuit has bulbs all over the trees. Every bulb on a circuit switches with
the others, and one program runs the circuits, then goes round again (14.5
seconds), the four steps of an old controller's "combination" setting:

| Step | What the lights do | Time |
|---|---|---|
| Flash | Two halves of the lights take turns, four times round | 5.6 s |
| Chase | One circuit out at a time, each in turn, twice round | 2.8 s |
| Fill | One circuit lights, then two, three, all, and they hold | 2.9 s |
| Glow | All of them fade almost out together, then back up | 3.2 s |

A bulb is its glass, always there and dim when it is out, and its light: the
bulb lit, a point of white on it and its glow in the leaves. It comes on and
goes out over 0.07 seconds, as a filament warms and cools, never in a hard
cut. Some bulbs are always lit, so the trees never go dark, and no bulb
blinks more than about once a second (WCAG 2.3.1 allows three flashes). With
reduced motion every bulb is lit, steady. The hero and the band run on one
clock.

The program is `LIGHT_PROGRAM` in `src/lib/season/scene/lights.ts`: a list of
steps, each how long it holds and how bright each circuit is (0 out, 1 lit),
with `fade` for a step that eases there. The CSS is generated from it into
`src/app/season-lights.css`. To change the pattern, edit the list, then:

```bash
npm run season:lights
```

`npm test` checks the file is up to date, and holds the program to the
promises above (`lights.test.ts`).

The landscapes themselves are autumn paintings. Until seasonal ones are
drawn, the other seasons regrade them with a CSS filter (`grade` in the
palette); see [Add your own artwork](#add-your-own-artwork).

## Change a season's colours

Each season is a short palette in `src/lib/season/tokens/palette.ts` (`PALETTES`).
Everything else is derived from it.

1. Edit the season's entry: `paper`, `accent`, `deep`, `ink`, `night`,
   `strip`, `nav`, `sliderBefore`, `sliderAfter`, `grade`, and, only for a
   slider panel too dark for dark words, `sliderInk` (the words' colour).
   The slider's wash and its words' colours are worked out from these
   (`sliderPanel`).
2. If you changed `night`, change `NIGHT_RGB` in `src/lib/season/season.ts`
   to match (a test fails if they disagree). If you changed `nav`, change
   `THEME_COLOR` there too: it is the browser's toolbar colour, and matches
   the nav bar (a test fails if they disagree).
3. Run `npm run season:tokens`. It rewrites `src/app/season-tokens.css`.
4. Run `npm test`. It checks that paper is still light, ink still dark, and
   text still readable (WCAG AA) on every ground in every season.

**How one colour becomes another** (`mapColor`): each autumn colour keeps its
*role* and its *contrast against the page*, and takes the season's hue.
Papers and browns follow the season's paper-to-ink range, and so do warm
whites (`#fffdf6`, `#f1ece6`), which are paper; oranges and rusts follow its
accent, so autumn's own accent becomes the season's own, exactly, and a
lighter orange stays as much lighter than it; purples follow its deep colour.
Greys, black, white and Notion's own colours (`.n-c-*`, `.n-bg-*`,
`.n-tag-*`) are left alone.

A colour written out as a literal (`#efe0bb`, `rgba(40, 20, 4, 0.5)`) never
changes with the season: write it as its token (`var(--k-efe0bb)`,
`rgb(var(--k-40-20-4) / 0.5)`) and run `npm run season:tokens`. Field Notes'
code blocks do this through shiki (`SEASONED_CODE` in
`src/lib/field-notes/highlight.ts`): their paper, ink and comments follow the
season, and the syntax colours stay apart in every season. Left warm on
purpose: the festive lights, the links page's sunlight and the wooden SLIDE
sign's lettering.

Autumn is not in `PALETTES` and cannot be changed there.

## Add your own artwork

Everything seasonal that is drawn in code is a stand-in for artwork. Each
piece below replaces one, with no other code to change.

### The pile at the foot of the page

The ground sits at `GROUND_LAYER` (`src/lib/season/scene/ground.ts`) in the page's
stack: over the page's sections and the footer strip it spills onto, under
everything that floats over the page (the nav with its phone menu and the
bookmark, the Festive bulb and bat, any pop-up). Anything new that floats
goes above it.

Autumn uses two pictures: `public/seasons/autumn/pile-main.webp` (most piles) and
`public/seasons/autumn/pile-alt.webp` (one), encoded from their originals in
`art/seasons/autumn/` by `npm run pictures` (docs/performance.md). For a season:

1. Draw the equivalents at the **same canvas size (1024 x 1403), transparent**,
   with the pile sitting where autumn's does. Keep the originals in
   `art/seasons/<season>/`.
2. Save them in `public/seasons/<season>/` (WebP keeps them small).
3. List them in `GROUND_ART` in `src/lib/season/scene/ground.ts`. Every
   season but autumn must have an entry (the type says so): there is no
   ground drawn in code to fall back on. `main` may be one picture or
   several, which the piles take in turn:

   ```ts
   export const GROUND_ART = {
     spring: {
       main: ["/seasons/spring/pile-main-1.webp", "/seasons/spring/pile-alt.webp"],
       second: "/seasons/spring/pile-alt.webp",
     },
   };
   ```

Leave `second` out to use `main` for that one pile too. Leave `main` out
too and the season has no piles at all: summer, whose clump of grass and
dandelion clocks (`art/seasons/summer/pile-dandelions.png`) packed four clocks
into one spot and, overlapping in autumn's nine places, crowded the foot.
Its tufts of grass are its ground, and single clocks stand sparsely in them
across the whole width.

Fit each picture to autumn's footprint first, so the piles overlap and sit
exactly as autumn's do (same number, same places, same size):

```bash
python3 scripts/fit-pile.py art/seasons/winter/pile-tall.png public/seasons/winter/pile-main-1.webp
```

A picture that cannot be flattened without spoiling it (grass with round
dandelion heads) takes `--whole`: it is scaled evenly instead, and comes
out a little narrower than a leaf pile.

`standing` lists single pieces standing in the grass: summer's dandelion
clocks, eleven on a desktop and five on a phone, about a tenth of the width
apart (a fifth on a phone) from one edge to the other, a pair here and there.
They are one whole clock, `art/seasons/summer/stem-full.png`, alone
(`stem-1.webp`) and with the two seeds drifting off it (`stem-seeds.webp`),
each mirrored or not and leaning a few degrees its own way; the half-blown
clock, `stem-half.png`, looked cut off and is not used. Each gives its left
edge, as a share of the page, how far its foot is above the strip's, and its
height as any CSS length: the grass is sized by the page's width while the
strip is a fixed 160 px (100 px on a phone), so a clock's height is part px
and part vw (`CLOCK_HEIGHT` in `ground.ts`) to keep its head, the top quarter
of the picture, at the grass's tips at every width.

The closing words above the foot ("Denot is where that kind of work gets
built.") stand clear of the grass in every window (the slider's panel grows
where it must, above). Under them (the left 38 % to 44 % of
a desktop, 51 % to 66 % of a phone) a clock is `nestled`: never taller than
the grass behind it, its head among the tips, so in any window it covers
nothing of the words the grass does not already. Right of them, over the
picture, the clocks stand a little clear. Unit tests work the sizes through
from 320 px to 2560 px against the tufts' own pixels; e2e tests check them on
the page in eleven windows, short and tall, and compare a screenshot of each
head with one with the grass hidden, to see at least half of it shows.

`behind` lists pieces drawn behind the piles and set higher, to fill whatever
lies in front of them: summer's row of thick tufts the clocks stand in, which
keeps the page from showing between the front rows' blades. Its foot sits low
enough that the front tufts hide it at any width (a unit test checks this at
768 px and 320 px). `front` lists low pieces drawn in front of the piles along
the very foot, overlapping the footer strip (summer's tufts of grass: two
rows of pale thick tufts and, between them, a row of the owner's deeper
olive tufts, `art/seasons/summer/front-tuft-1.webp` and `front-tuft-2.png`,
their feet hidden by the lower row and their blades rising through it for
depth). Pieces are drawn in list order, so a later one covers an earlier
one. `standing`, `behind` and `front`
each have one list for a desktop (768 px and wider) and one for a phone; trim each piece with
`python3 scripts/fit-pile.py --trim <original> <output.webp>` (add
`--max-width=480` for a large original: a tuft is drawn a few hundred pixels
wide at most; `--max-height` and `--largest`, which drops loose bits drawn
beside the piece, made the two clocks). Add
`solid: true` to draw the piles fully opaque (spring and winter do: pale petals and
snow let the dark footer show through otherwise). Nothing is faded: every
season's piles sit over the footer strip as autumn's do, so a picture needs
a clean foot (spring's third heap, with a pale flat base, is not used).
Spring's blossom piles, winter's snow piles and
summer's grass and clocks are the owner's. Spring's and winter's are laid out exactly as the autumn piles are, and the
drawn stand-in for a season with illustrations disappears.

`glow` adds a soft light behind all of it: summer's warm evening light
rising from the grass, behind the tufts and the clocks, with a halo of the
same light round each clock (its stem is thin enough to hold almost none, so
the halo gathers round the head). It gives, for a desktop and for a phone,
its `height` and the `halo`'s width, as CSS lengths that grow with the page's
width as the grass and the clocks do, so it looks the same on a phone and on
any desktop: the grass's tips stand two fifths of the way up the light at
every width (`calc(19.3vw - 10px)` on a desktop, `calc(37vw - 30px)` on a
phone, two and a half times the tips' height above the footer), and each
halo is some two fifths of a clock's head across. (A fixed height did not
do: a desktop's taller grass hid most of it.) Its foot is always on the top
of the footer strip, `PILE_STRIP.overFooter` above the pile strip's
(`ground.ts`, which `Footer.tsx` lays the strip out from), so nothing glows on
the footer, and that edge, where the light is brightest, is hidden in the
thick of the front grass. How it looks is in `seasons.css`
(`.season-ground-glow`): one warm colour, `--glow`, in overlapping pools risen
from the foot, so its top rises and falls as the grass does, over a low band
that keeps the light even between them; never more than two thirds opaque,
and every layer fading to nothing. Over the slider it reads as golden light on
the orange and the green; on the paper of the other pages, as a warm haze.

The ground is drawn in front of the page above it and of the nav, so the
light gives way to both (`src/components/season/GroundGlow.tsx`, measured
again whenever the window, the words or the page change size):

- **Words.** Wherever words marked `data-ground-clear` reach down into the
  light, it rises across them only to their lowest line, fading in over
  48 px below it and 160 px either side, so they read exactly as without it
  (`glowClearance`). The home page's closing words are marked (in a window of
  a laptop's height they come down into it), and so is every other page's
  `main` in `PageFrame` and `FieldNotesFrame` (on a wide screen it rises to a
  page's last lines). Text hidden from screen readers is ornament and does
  not count. The slider's great letters on the picture side ("lose yourself
  in") are not marked: they are the world behind, and in short windows the
  grass covers them already.
- **The nav.** It never grows so tall that, scrolled to the very foot of the
  page, its top would be behind the nav's bar (`data-ground-ceiling`): it is
  at most `glowCeiling` tall, 8 px clear of the bar. In a tall window this
  never bites; in a short one the light is shorter.

### What falls

Spring's blossom and petals, winter's snowballs and snowflakes and summer's
dandelion seed are all illustrations. To give a season its own:

1. Put the artwork in `art/seasons/<season>/` as transparent PNGs. A sheet
   may hold several separate pieces. Sprites are named after their sheet:
   `snowflakes.png` gives `snowflake-1.webp`, `snowflake-2.webp` and so on.
   Sheets named `pile…` are the footer piles and are skipped.
2. Cut them into sprites (192 px, WebP, into `public/seasons/<season>/`):

   ```bash
   python3 scripts/falling-sprites.py spring /tmp/preview.png
   ```

   It needs `pillow`, `numpy` and `scipy`. Pieces too faint to see on paper
   are left out; the preview shows what was kept. Artwork that is faint all
   over (the dandelion seed) is listed in `GAIN` and `SHADE` at the top of
   the script, which make it more opaque and darker so it reads on paper.
3. List the files it prints in `FALLING_ART` in `src/lib/season/scene/sprites.ts`:
   `large` for the main pieces (blossoms, snowballs), `small` for the rest.

They are only downloaded when that season is showing, never in autumn.

### The book's characters

Each project in Selected Work has its own character, the same in every
season: the witch (Starboard), the ghost (Dead Good Club), the diver
(Sea-Buddies), the owl (How to Puzzle Out AI Writing), the squirrel (Mobile
Free Mondays) and the car (REPO THEM); the dog (WagScouts) and the alien
(Jungr.Dryas) wait with their hidden projects. Which project has which is the `illustration` of each project
in `src/lib/site/projects.ts`; the pictures are listed in
`src/lib/site/illustrations.ts`.

To replace one, save the transparent original in `art/storybook/` under the
character's name and run `python3 scripts/storybook-art.py`. It drops the
haze and stray fragments around the cut-out and sets the character on the
canvas the book expects (864 x 1184, standing on the same baseline as the
others; a wide subject gets a landscape canvas). Copy the printed size into
`ILLUSTRATIONS` if it changed.

### A character's seasonal outfit

The characters never change: each belongs to a project. A season may dress
one differently.

1. Draw the **same character, pose and canvas size** (see
   `src/lib/site/illustrations.ts` for each one's size), changing only what it
   wears and the ground under its feet.
2. Save it as `public/seasons/<season>/<character>.webp`.
3. List it in `OUTFITS` in `src/lib/site/illustrations.ts`:

   ```ts
   export const OUTFITS = {
     winter: { witch: { src: "/seasons/winter/witch.webp", width: 864, height: 1184 } },
   };
   ```

Any character not listed for a season shows as it is drawn today.

### A landscape

The hero and the band are regraded autumn paintings in other seasons. To
replace one with a real seasonal painting, keep the **same composition and
size (1536 x 1024)** so the tree tops stay where the Festive pieces expect
them, then point that season's background at it in `src/app/seasons.css` (the
band's is `.season-band-bg`) and set its `grade` to `none`. If the trees have
moved, regenerate the tree-top mask (below).

### Spring's tree in blossom, its lanterns and its dew

With Festive on in spring, **one tree in each picture flowers**, heavily,
rather than blossom being scattered over every tree top: in the hero, the
lit crown right of the gap in the trees, over the path; in the "How we
work" band, the round tree on the right bank of the river. The flowers are
the owner's watercolour blossom (`BLOSSOM_ART`, the same pictures that
fall) with a few loose petals among them (`PETAL_ART`). They gather in
clumps, as cherry blossom grows along its branches, with leaves showing
between them; most are small and a few nearer ones larger, the
out-of-focus one at the back, each turned at random, over a soft pink haze
behind each clump. They are painted soft and a little see-through: every
flower is drawn through a slight blur, the far half (the back and the
smaller) more than the near, and the crown as a whole is slightly
transparent. They sit only on foliage cells inside the tree's ellipse
(`blossomTree` in `scenery.ts`: the middle of the crown and its two radii,
as fractions of the picture), fewer and smaller towards a ragged edge, so
the crown reads round rather than blocky. They are sized to the picture,
not the screen, so the crown is as full on a phone as on a wide desktop.
On a phone the band's picture is cropped to the river, so its tree is off
screen.

**More trees flower in the band**: the six the owner picked out (the two
round trees on the left bank, behind the words; the bush at the foot of the
tree in flower; and the three trees to its right). They are `blossomMore` in
`scenery.ts`, an ellipse round each crown like `blossomTree`, and flower the
same way, on their own foliage only. The hero has none; add an ellipse to
its list to give it one.

**The trees glow**, as blossom lit after dark does (yozakura, the night
viewing of cherry blossom). Behind the blossom, soft pink light lies in the
tree tops round the tree in flower, brighter near it and gone five of its
widths off (`GLOW_REACH`); its own crown is lit white-gold from low down,
as by lamps on the ground, with a fainter light round each other tree in
flower; and that light pools on the grass at its foot (`blossomFoot`),
with the two small lamps that throw it. The light breathes slowly. It is
all pale and warm, never more than half opaque over the trees, and fades
to nothing, so the picture stays a daytime one. A soft light also lies
where the landscape's `glows` say (`[x, y, radius across, radius down,
strength]`): in the hero's trees under the signature, and on the band's
two trees in flower behind the words. Strength 1 is a tree in flower's
light; more lays it over itself, which the band's two need, for every
piece behind the words is dimmed to a quarter so the words read.

**Paper lanterns** hang in the trees, small, each on its own short cord
from a leafy bough, here and there at random: never on a line, and never
on a trunk. `lanternTrees` in `scenery.ts` says which trees (boxes
`[x0, x1, y0, y1]`, as fractions of the picture): in the hero, the middle
and lower boughs of the trees right of the words, above the library stamp;
in the band, those of the right bank's trees. None hang in the tree tops:
the top quarter of the tree in flower's crown, and all above it, is left
to the blossom. Within them a lantern hangs only where
the whole of it, cord to foot, is over foliage (the tree-top mask) and
clear of the wood (the trunk mask, below), and no two hang nearer than
`LANTERN_GAP` tree-top cells, so there are four to six in each picture on
a laptop. `lanternSize` is a lantern's height as a fraction of the
picture's (0.0152: about 14 px on a laptop, twice that with its strip of
paper); each
is a little larger or smaller than the next. Each is the lantern of a
cherry blossom festival: pink paper on a frame wider at the top than the
foot, three faces showing, a rim top and bottom, a strip of paper hanging
below, lit from inside, with its light on the leaves round it. Where a
festival's name would be written it has a five-petalled blossom, so there
is no writing on it to get wrong. A lantern is drawn once (`lanternDefs`
in `scene.ts`) and each one uses it at its own size. Each sways a little
from where it hangs (2.4 degrees either way) and its light breathes, in
its own time (`LANTERN_SWAY`, 4.2 to 7.4 seconds), so no two move
together. On a phone the hero shows those in the part of the tree on
screen; the band's trees are off screen. With reduced motion they hang
straight, lit and steady. They are stand-ins drawn in code: to use artwork
instead, draw the lantern into `lanternDefs` as an `<image>`.

**Dew** comes with it, as the low morning sun catches it: small clear beads,
each with a dark rim, a little shadow and a steady point of white light.
Most of it is in the grass, where the landscape's `dew` boxes say (the
meadow right of the hero's words, round the library stamp and along the
foot of the picture; the banks of the river in the band), smaller further
off and larger near the foot; a little sits on the leaves and the blossom
(about one drop on the leaves for every five or six in the grass). Each
drop glitters at its own random moments, as the light hits it just so: a
white sparkle flashes out of it (most drops an eight-pointed one, long
points up, down and to the sides and shorter ones between; the rest a
smaller four-pointed one; each a little tilted, with a fine line round it
so it holds its shape against a pale meadow), turning a little and held
for a blink, there and gone in a fraction of a second, then dark again.
The two sparkles are drawn once (`sparkle()` in `scene.ts`) and each drop
uses one at its own size. Every drop has
its own cycle (`GLITTER_CYCLE`, 5.5 to 13 seconds, to the hundredth) and
starts somewhere in it, and has two sparks in it at uneven points (one of
two patterns, `season-glitter` or `season-glitter-alt`), so no two drops
keep time and none keeps a steady beat, and nothing sweeps across the
picture. Nothing is added to the sky and there is no glow round a drop, so
the dew never reads as fireflies. On a phone the band's dew is hidden,
because the picture is under the words there. With reduced motion the
drops stay, with their point of light, but never glitter.

To move the flowering tree, change `blossomTree` (and `blossomFoot`, where
it stands); `npm test` checks the ellipse holds enough foliage to be heavy,
and that every flower, lantern and drop lands where it should at four
screen sizes.

### The tree-top mask

Lights and blossom are only ever placed on foliage. Each landscape has a
mask (64 x 43 cells) read from the picture's own pixels, its original in
`art/scenes/`:

```bash
python3 scripts/foliage-mask.py art /tmp/preview
```

It prints the rows for `HERO_MASK` and `ABOUT_MASK` in
`src/lib/season/scene/scenery.ts` and writes a preview of each picture with its
mask laid over it. Paste the rows in and run `npm test`. The eyes',
fireflies', spring tree's and dew's positions are in the same
file, as fractions of the picture.

### The trunk mask

Spring's lanterns hang among the leaves and never on the wood. Each
landscape has a second mask for that, twice as fine (128 x 86 cells, for a
trunk is thin), "1" where the picture is trunk or bough: a cell counts when
a third of it is the dull grey-brown of pencilled wood, where a leaf is a
strong orange. It errs towards wood (a shadowed tangle of branches counts),
so a lantern is only ever hung where the leaves are plain.

```bash
python3 scripts/trunk-mask.py art /tmp/preview
```

It prints the rows for `HERO_TRUNKS` and `ABOUT_TRUNKS` in
`src/lib/season/scene/trunks.ts` and writes a preview of each picture with the
wood laid over it. Paste the rows in and run `npm test`.

## Change the words

Every word is a Site Copy slot, edited in Notion like the rest of the site
([site-copy.md](site-copy.md)). They all start with `nav.season.`: the
seasons' names, "Festive", what Festive means in each season, and the
bookmark's motto, questions and button. `{season}` in
`nav.season.prompt.update.switch` is filled with the season's name. On a
phone the picker's one glyph is named by `nav.season.turn`, "Season:
{season}. Tap for {next}": `{season}` the season it shows, `{next}` the one
a tap brings. The desktop's glyphs say the seasons' own names under the
pointer.

## How it works

- **The server always renders autumn** (`<html data-season="autumn"
  data-deco="off">`). Every page is static, so the season is worked out in
  the browser.
- **A tiny script at the top of `<head>`** (`src/lib/season/boot.ts`) reads
  whether the seasons are on (`localStorage`) and the tab's preview and
  when the tab was put away (`sessionStorage`, in a `try` of its own, so a
  browser that blocks one still gets the other), and sets `data-season` /
  `data-deco` before the first paint, so a returning visitor never sees a
  flash of autumn, nor of last season. It is built from `season.ts`'s own
  tables and numbers (the months, the southern time zones, `VISIT_GAP_MS`)
  and a test runs it against `seasonToShow()` for every month, hemisphere,
  stored value, preview and time away.
- **`SeasonKeeper` keeps it there.** React owns `<html>`. If a page ever
  fails to hydrate, React draws it again in the browser and writes the
  server's autumn and Festive-off back over the visitor's choice.
  `SeasonKeeper` (first in `<body>`) puts the stored choice back as it mounts,
  before the browser paints (`restoreStoredSeason()` in `store.ts`). It runs
  it again whenever the page comes back into view (`visibilitychange`,
  `pageshow`), so a page left open as the season turns moves on; never while
  a change of season is on its way. It also keeps the time for a preview:
  as the tab is put away (hidden, `pagehide`) it notes when
  (`markPreviewAway()`, only the first time, so a tab that keeps coming and
  going does not stretch the visit), and as the tab comes back it ends the
  preview if that was more than `VISIT_GAP_MS` ago, or takes the note away
  if not (`markPreviewBack()`).
  Hydration should not fail in the first place. A part of a page that reads
  where it is should be told by the page rather than ask `usePathname()`:
  behind the site's rewrites, the server can be given another path for a
  prerendered page. That is how the home page's nav once failed on
  denot.app, and every change of season there came back as autumn.
- **CSS does the switching.** `season-tokens.css` redefines the colour
  tokens under `:root[data-season="winter"]` and so on; `seasons.css` shows
  the right ground and regrades the landscapes.
- **`useSeason()` / `useFestive()`** (`src/lib/season/store.ts`) are for the
  few things that only exist in the browser: the picker, the bookmark, the
  drifting pieces, the festive scenes, the book's characters.
- **`setSeason(next)`** turns the seasons on and stores the preview (or ends
  it, for the season outside), reports `season_changed`, and asks
  `SeasonNight` to run dusk; the season is swapped at full dark. On a page
  whose opening starts in the night (the hero carries `data-season-opening`)
  it starts the page again instead (`page.startAgain()`): the browser is
  told not to put the scroll back for that one reload (`history.scrollRestoration`),
  the night stays down until the page goes, and `SeasonNight` settles the
  new page once loaded. As it falls it takes the page's pieces with it
  (`data-night="restart"` on `<html>`) and darkens only as far as the hero's
  own night (`data-restart`, `seasons.css`); the new page draws those pieces
  unseen from its first paint until its opening brings them in
  ([entrances.md](entrances.md)). `season_changed` is sent at once, by beacon, so it
  leaves with the page.
- **Festive placement** is responsive by construction: each piece is a
  fraction of its illustration, mapped through the same cover-fit and focus
  as the background (`coverMap`), so it stays on the tree tops from a phone
  to a wide desktop.
- **The "How we work" band's picture** is one layer, `.season-band-bg`,
  fixed to the screen and clipped to the band, in every season (autumn's
  grade is `none`) and at every width: the band is a window onto a still
  landscape, as `background-attachment: fixed` made it on a desktop (phones
  ignore that, or repaint it on every scroll). The picture **covers the
  screen, never the band**. On a phone the band is several screens tall, and
  a picture covering all of it was blown up five to twelve times and looked
  low resolution; covering the screen it is drawn at the size it is on a
  desktop. On a phone it is as tall as the screen with the browser's bars
  tucked away (`100lvh`), so it holds still, unscaled, as they come and go.
  The band's Festive pieces are laid out against the same fixed box. Its
  paper colour is part of the layer, since the picture's left half fades
  into it and the season's grade tints both. It is clipped twice: `clip-path`
  and `clip`, which snaps the band's edges to whole pixels as the band's own
  background once did, and which iOS Safari has always honoured for a fixed
  child.

**What is remembered**, in the browser only, never sent anywhere, and never
cleared by saying no to analytics:

| Where | Key | Value |
|---|---|---|
| `localStorage` | `denot-season` | `follow` once the visitor has changed season: the seasons are on. A season's name, saved before previews, reads the same |
| `localStorage` | `denot-season-month` | from before previews (the month a season was chosen in). Read by nothing, and taken away on the next change of season |
| `localStorage` | `denot-decorations` | `on` while Festive is on |
| `localStorage` | `denot-season-asked` | `1` once the bookmark has been answered, closed, rolled up or left behind; `glimpsed` after its page went once before it could be read (it drops once more) |
| `localStorage` | `denot-season-invited` | how many page loads the picker's invite has played on; `3` (`INVITE_TIMES`) once it is done, or once the visitor found the picker for themselves |
| `sessionStorage` (this tab) | `denot-season-preview` | the season this tab is previewing |
| `sessionStorage` | `denot-season-preview-away` | when the tab was put away, in ms (`Date.now()`), while a preview is kept; gone while the tab is on screen. More than `VISIT_GAP_MS` ago, the preview is over; a value it cannot read ends it too |

And for one reload only, in `sessionStorage`: `denot-started-again` (`1`)
while the home page that a change of season started again is loading.

A page whose storage is emptied under it (the browser's "Delete browsing
data", the developer tools' "Clear site data", another tab) writes nothing
back as it goes: the bookmark it had out is not counted as asked, and the
next load is a first visit, as the visitor meant it to be.

**Analytics** (only with consent): `season_changed` (`season`, `from`,
`source`), `decorations_toggled` (`on`, `season`, `source`) and
`season_prompt_shown` (`outside`) and `season_prompt_closed` (`how`:
`switched` (a season chosen with its switch or the picker) or `escape`
when answered; `clicked_away`, `scrolled` or `tabbed_away` (the action
that rolled it up, the third once `STAY_MS` was up) or `left_page`
(another page, a reload, the tab closed) when the visitor went on
browsing; always with `out_ms`, how long it had been out, and `actions`,
the visitor's actions on the page meanwhile). With `left_page` it also says how the page went, as far as the
page can tell (`src/lib/analytics/leaving.ts`, from the Navigation API's
`navigate` event): `left_by` is `script` (the page's own code, with
`left_from`: the calls that asked), `link`, `history` (Back or Forward
within the page), `browser` (no `navigate` event: the browser's reload
button or keys, a trackpad's pull, the tab closed) or `unknown` (a browser
without the Navigation API); `left_as` is the navigation (`reload`, `push`,
`replace`, `traverse`); `pulled_down` is a wheel turned upwards at the very
top in the moment before (a trackpad pull down); `drops_again` is true when `out_ms` was under `READ_MS`
and it will drop again on the next load. `source` is `picker` or `prompt` (the bookmark's switch) for a
season, and always `picker` for Festive (the lightbulb). Every
`season_changed` turns the seasons on; one from the picker to a season
that is not the one outside is a preview. Nothing is sent as a preview
ends or the calendar moves on, since the visitor changed nothing.

Every page of the site also says how it came to be reloaded, bookmark or
no bookmark: `page_reloaded`, sent by the page that loads, with what the
page before it saw as it went (`src/lib/analytics/reloads.ts`). A change
of season on the home page reads `left_by` `script`, `left_from`
`Object.startAgain …`. The README's
[Why did a page reload?](../README.md#why-did-a-page-reload) has the
whole table.

## Where the code is

| | |
|---|---|
| `src/lib/season/season.ts` | Seasons, today's season by date and hemisphere, `seasonToShow()` (a live preview, else the season outside once the seasons are on, else autumn), `FOLLOW`, `follows()`, `VISIT_GAP_MS`, `previewLapsed()`, `seasonOrDefault()`, `NON_AUTUMN_SEASONS` |
| `src/lib/season/storage.ts` | The keys; `readStoredSeason()` (the season to show, now) and `writeStoredSeason()` (the seasons on, and the preview set or ended); `markPreviewAway()` and `markPreviewBack()`; `bookmarkDue()` (not asked, the seasons not on, the season outside not autumn); `READ_MS` and `markGlimpsed`, for a bookmark taken away unread; `inviteDue()` and the invite's count |
| `src/lib/season/bookmark-stay.ts` | When the bookmark comes (`PROMPT_AFTER_MS`, `AFTER_BANNER_MS`, `PING_BEFORE_MS`), how long it stays out as the visitor browses on, and what counts as an action: `STAY_MS`, `ROLL_UP_ON_ACTION`, `ACTION_GAP_MS`, `SCROLL_AWAY_PX` |
| `src/components/season/bookmark-motion.ts`, `use-leaf-arrival.ts` | The leaf's flight to the picker (`FLIGHT_MS`, 1 s) and the wait for it; the bookmark's unroll and roll-up (`unroll`, `rollUp`) |
| `src/components/season/SeasonControls.tsx`, `src/lib/season/picker.ts` | The picker: the desktop's bare glyphs and the phone's one glyph, tapped through (`TURN_HOLD_MS`, `nextSeason`); the invite's timing and steps (`INVITE_AFTER_MS`, `INVITE_STEP_MS`, `INVITE_STEPS`, `INVITE_TIMES`, `riffleAt`) |
| `src/components/season/use-season-invite.ts` | When the invite plays, and what stops it; `inviteDue`, `markInvited` and `markPickerFound` in `storage.ts` |
| `src/lib/season/boot.ts` | The pre-paint script |
| `src/lib/season/store.ts` | `useSeason`, `useFestive`, `setSeason`, `setFestive`, `restoreStoredSeason`; `SEASON_CHOSEN_EVENT`, which the bookmark takes as its answer |
| `src/lib/season/tokens/palette.ts` | The palettes and `mapColor`; the slider's panel colours (`sliderPanel`) and the strength of its ghost letters under the words (`GHOST_UNDER_WORDS`) |
| `src/components/home/BeforeAfterSlider.module.css`, `src/components/home/use-words-end.ts` | The slider's solid page, its wash and the ghost of the world's letters; where its words end and how tall they are, measured, so they stand clear of the ground |
| `src/lib/season/tokens/tokens-css.ts`, `scripts/season-tokens.ts` | The generator for `season-tokens.css` |
| `src/lib/season/scene/scenery.ts` | Each landscape's tree-top mask, eyes, pumpkins, firefly zones, spring's trees in blossom, the trees its lanterns hang in, and dew; `BLOSSOM_ART`, `PETAL_ART`, `PUMPKIN_ART`, `PUMPKIN_GLOW_ART` |
| `src/lib/season/scene/trunks.ts`, `scripts/trunk-mask.py` | Each landscape's trunk mask, which keeps spring's lanterns off the wood |
| `src/lib/season/scene/cover.ts`, `scene.ts` | Placement maths and the festive drawings |
| `src/lib/season/scene/lights.ts`, `scripts/season-lights.ts`, `src/app/season-lights.css` | Winter's Christmas lights: their program, and the keyframes generated from it |
| `src/lib/season/scene/ground.ts`, `sprites.ts` | The ground's illustrations and how they are laid out (`GROUND_ART`); the pictures that fall (`FALLING_ART`) |
| `src/components/season/` | Picker and switch, bookmark, night, decorations, drifting pieces, ground, the ground's glow |
| `src/lib/analytics/leaving.ts` | How a page went, as far as the page can tell: who took it (`left_by`, `left_from`, `pulled_down`) and what the visitor's hands were doing (`reload_key`, `pointer`) |
| `src/lib/analytics/reloads.ts` | `page_reloaded`: every page keeps watch, and a page that came by a reload says how the page before it went |
| `src/components/season/FestiveButton.tsx`, `public/festive/lightbulb.png` | The Festive lightbulb in the corner, and its nudge past the storybook |
| `src/lib/motion/entrance.ts` | What is unseen until script brings it in, so the page that starts again opens without a flash ([entrances.md](entrances.md)) |
| `src/app/seasons.css`, `src/app/season-tokens.css` | Styles; generated colours |
| `src/lib/site/illustrations.ts` | Characters and their `OUTFITS` |

## Tests

- `npm test`: dates and hemispheres; autumn for good until the seasons are
  turned on, then the season outside, north and south, and a preview for
  its visit (`seasonToShow()`, `previewLapsed()`, `storage.test.ts`: the
  picker and the bookmark both turn the seasons on, picking the season
  outside ends a preview, a preview lasts while its tab is on screen however
  long, ends after more than 30 minutes away but not at 30, is timed from
  when the tab first went away, is never brought back once over, a choice
  saved before previews follows the seasons, and a value it cannot read is
  never a preview); the boot script against `seasonToShow()` in every month
  from November 2026 to December 2027 and seven time zones, for every stored
  value, preview and time away (87,808 cases), and against
  `seasonOrDefault()`; a page left open as the season turns moving on as the
  visitor comes back, and a preview left for more than 30 minutes ending the
  same way (`SeasonKeeper.test.tsx`, `store.test.ts`), but never over a
  change on its way; another tab turning the seasons on (`store.test.ts`);
  when the bookmark drops (`SeasonPrompt.test.tsx`, `use-leaf-arrival.test.tsx`:
  in December, in Sydney's summer, never in October and nothing marked, then
  in December; never to a visitor following the seasons, nor once the
  picker is used while it waits); the leaf's flight, 1 s, turning one way
  and no faster than it did over 1.9 s, and the bookmark unrolling and
  rolling up by `transform` and `opacity` alone, its window and sheet
  moving against each other, turning round where it is if put away
  mid-unroll (`bookmark-motion.test.ts`);
  the picker (`SeasonControls.test.tsx`): the desktop's radios, named and
  saying their names for the eye only, the dot under the season; the
  phone's one glyph turning on at a tap and saying so, nothing drawn round
  it, its season chosen `TURN_HOLD_MS` after the last tap and not before,
  that wait no longer than the glyph's turn and a little, a season passed on the
  way never chosen, all the way round choosing nothing, settling on a
  season changed meanwhile, and choosing nothing once it is gone; the
  invite's steps on both, choosing nothing; when the invite plays
  (`use-season-invite.test.tsx`: after the opening, after the cookie
  banner, in a tab someone is looking at, once, counted; never while not
  due, with reduced motion or where the picker is not drawn; a visitor
  who finds the picker first, by pointer or keyboard, stopping it for
  good, as it plays too), and when it is due (`storage.test.ts`: three
  page loads at most, never once the seasons are on or the picker found,
  giving way to the bookmark on the home page only; `picker.test.ts`: the
  phone's riffle through the three seasons a tap brings and home);
  cover-fit maths, festive placement on the masks at four screen sizes
  (spring's flowers in clumps of many sizes on their one tree, soft, round and thinning at the
  edge, and the blossom pictures' sizes read from the files; the band's six
  more trees in flower; spring's lanterns, small, scattered at many
  heights with no line between them, each wholly among the leaves and clear
  of the wood at four screen sizes, lit, swaying in its own time, clear of
  the hero's words and stamp, none in the tree tops, with no writing on
  them; the soft light under the hero's signature and on the band's two
  trees behind the words; the trees' glow behind the blossom, on foliage only,
  brighter near the tree, pale, warm and fading to nothing; autumn's one
  pair of eyes on screen at every size; winter's bulbs wired to their
  circuits left to right, each circuit across the trees), the lights'
  program (`lights.test.ts`: the CSS up to date, flash, chase, fill and glow
  as written, never dark, a filament's warm-up, no bulb blinking more than
  once a second), the
  generated colours and their contrast, autumn's literals, winter's one cold
  family (every paper, brown and gold blue-grey), each season's accent
  exactly the owner's, the slider's panel showing the owner's colour (its
  wash that colour itself, or for winter's snow words the same red, deeper)
  and every word on it to AA over the wash and over a ghost letter, the
  ghost counted at the strength the stylesheet draws it, each darkened no
  further than it needs, the browser's bars matching the nav bar,
  Field Notes' code readable in every season, and summer's
  foot (the rows of tufts; its clocks whole, read from their pixels, the
  half-blown one refused; sparse from edge to edge; their sizes, worked
  through at every width against the grass and the closing words; and the
  glow behind them, its foot hidden in the front grass, the tips two fifths
  of the way up it and every head in it at every width, each halo growing
  with its clock, warm, soft and fading to nothing, giving way to words
  (`glowClearance`) and the nav (`glowCeiling`)). `GroundGlow.test.tsx` holds
  the glow's measuring: clear of the words reaching into it but not of
  ornament, below the nav's bar, measured again on a resize, and clear of
  nothing out of season.
- `npm run test:e2e` (`e2e/seasons-*.spec.ts`): a first visit opens in autumn
  with autumn's exact colours; in winter the canvas (a phone's system bar),
  the nav bar and the browser's theme colour are one, and the slider's panel
  is `#C84B43`, solid, with snow-white words over the same red deepened; in
  spring and summer the panel's wash is the owner's colour itself, solid,
  and its label reads; the bookmark waits for the cookie banner,
  names the right season (London and Sydney in December, October), asks
  nothing about Festive, stays out `STAY_MS` however the visitor scrolls
  (on a phone too, where a swipe is not a click away) and as long as they
  keep still, then rolls up on the third scroll, click elsewhere or Tab
  (not counting the picker, its clasp), turns round if put away while
  still unrolling, is answered by changing season (it rolls up under
  the dusk and the page starts again without it), is put away for good by
  a reload (told as the browser's, or as the page's own with where it
  asked), stays put, with the page, when the visitor reaches up at the very
  top, and never drops twice; a stored season applies before paint even with scripts
  blocked; the home page and three others hydrate without a hitch and keep
  a stored season and Festive; the picker passes through night, persists
  and carries to Field Notes; the Festive lightbulb in its corner, its glow,
  flicker, sparkles and keyboard, and its two pulses past the storybook (and none
  before it, none when Festive is on, none with reduced motion); spring's
  one tree in blossom right of the hero's words, soft and a little
  see-through, its small lanterns right of the words and above the stamp, on no
  line, each drawn, lit and swaying in its own time, the crown's light round it
  and the pool and lamps at its foot, and its dew, mostly in the grass, glittering at random (each
  drop on its own cycle, lit at its spark and dark just after; no beams or
  clouds), the band's seven trees in flower, lanterns and dew, held still
  with reduced motion (lanterns hanging straight, the light steady) and the
  band's dew hidden on a phone; the band's picture covering the screen, not
  the band, on a phone and a desktop in autumn and spring, holding still as
  the words scroll over it and showing nowhere past the band's edges;
  summer's grass with no piles and whole
  dandelion clocks standing sparsely in it from edge to edge, never taller
  than the grass under the closing words (and clear of them in a window of
  usual height), every head showing above the grass; and its glow, from the
  footer's edge to above every head, behind the clocks, the grass's tips two
  fifths of the way up it and each clock's halo two fifths of its head on a
  phone and on desktops, the page as much lighter and warmer just above the
  grass on a desktop as on a phone, the words of the home page and of About,
  Sponsor and Work exactly as without it in eight windows (its pictures
  taken once the opening's stars have gone from over the page: `starsGone`,
  `e2e/support/visitor.ts`), its top never
  behind the nav scrolled to the foot of a short window, and no glow in any
  other season;
  Festive in
  both landscapes and at four widths, and its bulb on the home page only;
  winter's lights, every bulb on one clock and as bright as its circuit should
  be at six moments of the program, and lit and steady with reduced motion; the
  picker on a phone one glyph in the middle of the bar, a 44 px button
  named for its season, tapped through to change season with the menu
  shut or open and not in the menu, each tap turning it on and its season
  chosen `TURN_HOLD_MS` after the last tap, to the millisecond, and with
  nothing drawn round it (a season passed by never chosen,
  all the way round nothing), and on a desktop its glyphs bare, the season
  deep with the dot under it, the others quiet, a name under the pointer
  and the keyboard's focus, the dot running to a new choice; its invite
  (desktop: each glyph lit in turn, on three loads and no more; phone: the
  glyph through the seasons and home, a ring spreading; never for a
  visitor who found the picker first or has changed season, giving way to
  the bookmark on the home page and playing on the next page; never with
  reduced motion); reduced motion;
  analytics only after consent. The bookmark (`e2e/seasons-visit.spec.ts`,
  "a first visit"): winter offered in December, once, and summer in Sydney;
  in October no leaf, no bookmark and nothing stored, and the same browser
  gets it in December; none in Sydney's April; none to a visitor who has
  used the picker. "Previewing, and following the seasons"
  (`e2e/seasons-visit.spec.ts`): a visitor who never changed season is
  autumn all year; the picker previews a season for the rest of the visit,
  across pages and a reload, and the next visit is the season outside; a
  preview holds while its page is on screen, and ends after more than 30
  minutes away; picking the season outside ends a preview; following the
  seasons, the season outside before anything paints, even with scripts
  blocked, and in Sydney the season there; a choice kept before previews
  follows the seasons; another open tab follows once they are on but keeps
  its own preview; and a tab left open as the season turns moves on when
  the visitor comes back to it. `e2e/site-pages.spec.ts`, "background
  pictures on a phone": on every page, in all four seasons with Festive on,
  no background picture is drawn bigger than it is (more than one CSS pixel
  for each of its pixels); run against the code before, it names the band's
  picture, drawn at 1.87 times its size. `e2e/entrances.spec.ts` films the home
  page starting again, frame by frame: the dusk's last frame holds none of
  the page's pieces and is the very night the new page opens on, and no
  piece shows, goes and comes back. `FestiveButton.test.tsx` holds the bulb's
  sparkles and nudge in isolation; `SeasonPrompt.test.tsx` holds the
  bookmark's one question, its answer by changing season, its staying out
  `STAY_MS` to the millisecond whatever the visitor does and for ever while
  they keep still, its rolling up on the third action after that (a
  scroll, a click elsewhere, Tab; one scroll's many events one action, a
  nudge none, a click and what it brings one, a touch starting a swipe
  not a click, the bookmark and its clasp nothing), and its going
  for good on a reload, another page and the back/forward cache, said with
  how the page went (`leaving.test.ts` holds that telling in isolation);
  and, taken away before it could be read, its dropping once more, up to
  `READ_MS` and no further, and never a third time; and, its storage
  emptied under the page, its writing nothing back. `e2e/seasons-bookmark.spec.ts`
  reloads it the moment it drops, as seen live, and sees it drop again on
  the page that loads and stay there; empties the site's storage as the
  browser does, with it out, and sees a first visit again; and sees the
  page a change of season started again say so (`page_reloaded`).

## Troubleshooting

**The season changes, then snaps back to autumn.** A page failed to
hydrate (the console shows React error #418), so React drew it again with
the server's `<html>`. `SeasonKeeper` puts the season back, but find the
mismatch: compare the page with scripts off against the page after React has
run. Anything that renders from `usePathname()`, the date, or storage on
the server is the usual cause.

**`npm test` says `season-lights.css` is out of date.** The lights'
program changed. Run `npm run season:lights` and commit the file.

**`npm test` says `season-tokens.css` is out of date.** A colour token was
added or a palette changed. Run `npm run season:tokens` and commit the file.

**A new colour does not change with the season.** It was written as a
literal. Write it as a token instead (`var(--k-8a3a05)`, or
`rgb(var(--k-242-228-196) / 0.6)` for a see-through one) and run
`npm run season:tokens`. The token's name *is* its autumn value.

**The festive lights are off the trees.** The illustration changed, or its
`background-position` did. Regenerate the mask, and check `focusX` /
`focusY` in `scenery.ts` match the CSS.

**The bookmark does not appear.** It shows once per browser. To see it
again, open the site in a private window, which starts with nothing stored
(and, unless they are allowed there, runs no extensions); or clear
`denot-season-asked` from the site's local storage, or delete the site's
data, and reload. It also waits for
the cookie banner to be answered. A reload with it out puts it away too,
as going to another page does, once it has been out for `READ_MS`.

**The bookmark goes the moment it comes, and the page reloads.** Seen in
December 2026 in the owner's Chrome on a Mac, testing a first visit (the
site's data deleted with Chrome's "Delete browsing data", a reload, then
"Accept All"): in eight tests on 4 December the page reloaded by itself,
0.8 to 9.8 s after the choice. What is known:

- Nothing on the page was touched first. PostHog's own account of each of
  those page views has no click, the page still at the very top (scrolled
  0 px), and no `season_changed`.
- It does not follow the leaf or the bookmark. Twice it came before the
  bookmark was out (once 0.8 s after the choice; the bookmark could not
  then drop sooner than 2.3 s after it), the other times 0.1 to 6.7 s after it
  dropped. And in four of the tests the page it reloaded into flew the same
  leaf and dropped the same bookmark 8 s later, and stayed.
- It may follow the deletion instead: in the two tests where the recording
  of the visit before shows when the data went, the reload came about 18
  and 19 s later.
- The same steps in a clean Chrome 158 never reload it, on a local build
  and on denot.app itself: Chrome's own "Delete browsing data" dialog, a
  real reload key, "Accept All", and the data deleted a second time under
  the accepted page.
- Of everything the home page runs after "Accept All" (23 scripts: the
  site, Google's tag, PostHog and its add-ons), two calls can reload a
  page: a change of season (`startAgain`, which sends `season_changed`
  first: none was sent, and the season stayed) and Next's router on a
  history entry it did not write (the site writes none).

So it is asked for from outside the page's code, in that browser: an
extension, the developer tools, or the browser itself. The page that
loads now says which, as far as a page can know: read that visit's
`page_reloaded` with the README's
[Why did a page reload?](../README.md#why-did-a-page-reload). The quickest
check by hand is a private window: extensions do not run there unless
allowed to. Whatever reloads it, the bookmark is not lost to it: gone
within `READ_MS` of coming out, it drops again on the next load.

**The bookmark stays out while I scroll.** As it should, for 8 s
(`STAY_MS`); after that it rolls up on the third scroll, click elsewhere or
Tab, and never while the page is left alone. Escape or changing season puts
it away at once. See [Why 8 seconds and three actions](#why-8-seconds-and-three-actions).

**The bookmark drops a second time.** Only if its page went within
`READ_MS` of it coming out (`denot-season-asked` is `glimpsed`), and then
only once. Otherwise it should not: a reload puts it away (`pagehide` in
`SeasonPrompt.tsx`), and so does a change of season (it listens for
`SEASON_CHOSEN_EVENT`). If it flies in again after the home
page starts again, the change did not come through `setSeason`, which
sends that event.

**A test comparing pictures of the home page fails now and then, by a few
shades.** The opening's stars (`TwinklingStars.tsx`) lie over the whole
window, with a faint wash, until a second or so after script has run. With
reduced motion they hold still and then go at once, so the page looks at
rest while they are there, and a picture taken before they go differs from
one taken after by about 4 in 255 all over. Wait for them first:
`starsGone(page)` (`e2e/support/visitor.ts`), as `restingColours` in
`e2e/seasons-picker.spec.ts` does. Before it did, "summer's glow keeps clear of
words" failed 6 runs in 12; since, none in 12.

**A visitor is stuck on a season.** Look at the site's storage in the
developer tools (Application):

- `denot-season` missing (or not `follow` nor a season's name): they have
  never changed season, so autumn is right. Changing season with the
  picker or the bookmark turns the seasons on.
- `denot-season` is `follow` and the tab's session storage has
  `denot-season-preview`: that tab is previewing. It ends when the tab is
  closed, after more than 30 minutes away from it, or when they pick the
  season outside. To end it now, delete `denot-season-preview` and reload.
- `follow` and no preview, yet the season is wrong: the season comes from
  the visitor's own clock and time zone. A wrong date or zone on their
  device gives the wrong season.

Clearing the site's data makes it a first visit again: autumn.

**The bookmark does not drop in autumn.** As it should: it only asks while
the season outside is not autumn, and in autumn there is nothing to ask.
To see it, give the browser a winter date or a southern time zone (in the
developer tools, Sensors, Location), or wait for December.
