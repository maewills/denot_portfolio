# Accessibility

The site aims at WCAG 2.2 AA on every page, in every season, on a phone
and a laptop. This covers what holds it there, what is let through on
purpose and why, and what a person still has to check.

## What checks it

- **`e2e/accessibility.spec.ts`** runs axe-core (a dev dependency) with
  its WCAG 2.0, 2.1 and 2.2 A and AA rules, and its best practice
  (landmarks, heading order), over every page in all four seasons, on a
  phone and a laptop, at rest with reduced motion. It does the same with
  Festive on, and over what a visitor opens: a first visit's cookie banner
  and season bookmark, the phone menu, a case study's panel, the Ko-fi
  dialog and the slider at both ends. Any rule broken anywhere fails it.
  It is part of the whole suite (`npm run test:e2e -- --trace off`); add a
  new page to its `PAGES`.
- It also pictures the keyboard's ring on the controls an outer ring
  would be lost on (see [Focus](#focus)), and fails if one shows at less
  than 3:1; and walks the keyboard through every page, failing on a stop
  that looks the same focused and not.
- It reads every page at 400% and 200% zoom and with the reader's own
  text spacing, every page of the book at five widths with and without it,
  and goes up and down five long pages with Tab and Shift+Tab (see
  [Zoom and text spacing](#zoom-and-text-spacing)).
- Two of its checks are in the smoke set, so every pull request runs them:
  the home page against every rule, and the skip link working on five
  kinds of page.
- `src/components/chrome/SkipLink.test.tsx` fails if any `<main>` in the
  code lacks the skip link's target (`id={MAIN_ID}`).

axe reads colours from the CSS. Where words sit on a picture, or on paper
shaded toward a book's spine, it cannot say, and leaves them for a person
(its "incomplete" results). Those were measured in pixels when this was
written (see [Contrast](#contrast)); a change of colour or picture under
words needs measuring again.

## Landmarks and the skip link

- Every page has one `main`, with `id="main"`
  (`MAIN_ID`, `src/components/chrome/SkipLink.tsx`).
- The **skip link** is the first thing in `<body>` and the first thing Tab
  reaches: a tag of ink in the top left-hand corner, out of sight until
  then (`globals.css`, `.skip-link`). It is a plain link to `#main`, so
  the browser moves the place Tab goes on from as well as the page. Its
  words are the Site Copy slot `nav.skip` ("Skip to content").
- The page's footer landmark (`contentinfo`) is the dark strip
  (`src/components/UnderLeafSection.tsx`). The leaf pile above it is the
  ground it stands on, a picture, so its `<footer>` is `role="presentation"`
  (`src/components/chrome/Footer.tsx`).
- The Festive lightbulb has a landmark of its own, an `aside` named
  "Festive", outside the nav (`src/components/chrome/Nav.tsx`).
- The cookie banner is a labelled region, its heading an `h2`.

## Names

A control's name starts from, or holds, the words on it, so a voice
command for what is on the screen finds it (WCAG 2.5.3, label in name):

- The book's numerals are named by the numeral and then the work
  ("II REPO THEM"), the way on by its words ("Next REPO THEM"), and "Read
  the case study" by its words, described by the work's name (the page's
  heading). The book's words are in `docs/site-copy.md`.
- On the Art page a track's button is named by what it does, unseen
  (`art.track.play`, "Listen to {title}"), and then the words on it: whose
  it is and "Plays from Bandcamp".

A link or button with no words of its own (a mark in the footer, an arrow)
is named by its slot alone.

## Headings and names

What a screen reader is given was read page by page, from the browser's
own accessibility tree, and these hold it (`e2e/accessibility.spec.ts`,
"what a screen reader is given"):

- **Every band of the home page starts with a heading**, so a reader can go
  band to band: the Intro's and About's display lines are `h2`s, as Selected
  Work's title is, and the Experience Design band is "Denot Builds", its
  kicker over its title (`BeforeAfterSlider.tsx`). They look as they did:
  measured, the same box and type at 390, 1024 and 1440 px.
- **The shouted words over the "before" world** ("Building worlds to lose
  your self in") are one paragraph, a word or two to a line, not six.
- **The top bar is named** (`nav.label`, "Main"), as the footer's is
  (`footer.nav`), so the two are told apart in a list of landmarks.
- **Nothing is said twice.** The names on slips under the footer's and the
  link page's marks are drawn, not read (`content: attr(data-tip) / ""`):
  the links are named already. Roman numerals drawn by CSS (the menu's
  chapters, the Intro's list, the Art page's plates) are drawn the same way.
- **The case study panel gives the focus back.** It closes by going Back,
  which takes it out of the page first, and a dialog taken out of the page
  gives the focus to nobody; so it hands the focus back itself, to the
  book's Read link, whether it closed from its button, Escape, the shade
  round it or the browser's Back (`CaseStudyOverlay.tsx`).
- The phone menu makes the page behind inert while it is open, and Escape
  closes it with the focus back on its button. The Ko-fi popup and the
  panel are native modal dialogs.

Some names are her words in Notion, and are hers to change: the slider is
"Slide the page to see the world beneath" (`xd.handle.alt`), the cat "A
black cat with amber eyes, lying down and looking up" (`xd.cat.alt`) and
the badge in the top bar "Available for new work" (`nav.badge`), as she
set them on 11 December 2026. Where the slider's edge rests is said in
words as well as a number, "70% page, 30% world beneath"
(`xd.handle.value`, its `{page}` and `{world}` the two percents), at every
step of a key, a drag or a swipe (`use-slide-edge.ts`). The edge, moved
off its rest, covers the page's words, as a before-and-after slider does:
they are whole again at the rest and at the far right, and a screen reader
reads them whole wherever the edge is, since the cut is only drawn.

## Contrast

Words hold 4.5:1 against what is behind them, 3:1 when large (24 px, or
18.66 px bold); a control's edge and its focus ring hold 3:1. The colours
are set in autumn's terms and every season's map from them
(`src/lib/season/tokens/palette.ts`), keeping their contrast with that
season's paper, so a fix in autumn's colour holds in every season. Measure
it anyway.

Where the site's own ash (`#7a5c38`) and pumpkin (`#c4520a`) fall short,
a shade deeper is used:

| Where | Ink | Why |
|---|---|---|
| The book on the home page (`Folio.module.css`, `.folio`) | ash `--k-5e4426`, rust `--k-8a3a05` | its paper is shaded toward the spine |
| Section labels (`globals.css`, `.section-label`) | `--k-6b5030` | they stand on a season's bands as well as on paper |
| "Make a mark" over the hero's leaves (`Hero.tsx`) | `--k-5e4426` | the picture behind |
| The Intro's struck words (`globals.css`, `.intro-struck`) | `--k-6b5030` | the pencil stroke runs behind them |
| "Scroll…" under the hero (`Hero.tsx`) | `--k-6b5030` | unheard, but an instruction, so read |
| The CV's dates (`site-pages.css`, `.pg-cv-dates`) | `--k-8a3a05` | read through the stamp's worn edge |
| A Field Notes tag's count (`globals.css`, `.fn-tag-count`) | its tag's own, at full strength | faded, it fell short |

The About band on the home page is a window onto a picture fixed to the
screen, so its words pass over every part of it as the page scrolls. Its
coloured words (the label, the quote, "More about") wear a halo of the
band's paper, opaque at the letters' edge, and the quote is the deeper
rust `--k-a8430a` (`seasons.css`, "How we work" band). The link-in-bio
page's words wear the same halo (`links.css`).

## Focus

The focus ring is a pumpkin outline, 2 px, 3 px off the control
(`globals.css`, `:focus-visible`). Where that would not show:

- A notched ink button (`.btn-primary`, the book's "Read the case study",
  a case study's way out to the live work, `.visit` in
  `CaseStudy.module.css`) is cut by a mask, which would cut a ring outside
  it away; its ring is paper, inside it.
- A Field Notes film's play button (`.n-video-play`) fills its frame, whose
  overflow would hide a ring outside it; its ring is paper, inside it, on
  the night.
- On the footer's dark strip every ring is paper (`.footer-strip`).
- The book, while it has the keyboard (its arrow keys turn the pages), is
  ringed just inside its edge, over its pages. The ring is the focused
  element's own `::after` (`.folio:focus-visible::after`), not a child's,
  so a check that compares only the focused element and its
  pseudo-elements (as the web-quality audit's keyboard walk does) sees it.
  It runs the book's own height, however tall its words make it. A click on
  a page gives the book the arrow keys too, without the ring: that is the
  keyboard's (`use-flip.ts`, `focusVisible: false`).
- The skip link's ring is paper, inside it.

Each of these is checked in pixels (`e2e/accessibility.spec.ts`, "a
keyboard's ring"): reached by the keyboard, the control and 8 px round it
are pictured focused and not, and the pixels that differ by 3:1 or more
must be at least its perimeter, a 1 px ring's worth. A new control that
would lose an outer ring (a mask, a frame that hides overflow, a dark
ground) belongs in its `CUT_AWAY` list.

## Zoom and text spacing

A page is read at 400% zoom (WCAG 1.4.10: a 1280 px window at 400% is
320 by 256 CSS px, which is what the spec sets), at 200% (640 by 512), and
with a reader's own text spacing (WCAG 1.4.12: line height 1.5, letters
0.12 em apart, words 0.16 em, 2 em after a paragraph).

- **Nothing scrolls sideways.** `html` and `body` clip sideways
  (`globals.css`), so words past the window's side would be lost, not
  scrolled to. A code block and a table scroll on their own, and can be
  reached by the keyboard to do it.
- **No words are cut.** Nothing clips text it holds: a Field Note's file
  name wraps rather than ending in an ellipsis (`.fn-prose .n-file-name`).
- **A link stays inside a phone's window.** A case study's "Visit" link
  may break before each dot of its address, its arrow kept with the last
  part (The Sailor's Oracle's once ran past a 320px screen, its arrow past
  a 390px one). `e2e/work-case-studies.spec.ts`, "every case study on a
  phone", opens every case study at 320 and 390px and fails if a link or
  button, or the words inside one, runs past the window's side, or if the
  page scrolls sideways.
- **The book grows to its fullest page.** Its pages are a set height, so a
  long title or the reader's own spacing once cut words away: "How to
  Puzzle Out AI Writing" lost "Writing" on every laptop, and with text
  spacing every page lost its foot (its link and the next work). Now a
  title wraps (`Folio.module.css`, `.name`), and each story page is drawn
  again inside the book, out of sight and unheard (`.sizer`), its words in
  flow, all in one grid cell: the book is as tall as the page with the
  most words needs, never shorter than it is drawn. That is CSS alone, so
  the book has its height on the first paint, before script and with none,
  and keeps it as the words change size (a font coming in, the reader's
  spacing, zoom). On a phone the pictures give way instead.
- **The hero's words start below the nav** at any height: it keeps 5 rem
  above and below them (`globals.css`, `.hero-section`), so at 400%, at
  200% and on a phone on its side they are not under the bar.
- **A focused control is never under the nav** (WCAG 2.4.11). The nav, and
  a case study's bar, stay over the top of the window, and going back up a
  page with Shift+Tab the browser brings each stop just into view, under
  them. Every control asks for 5 rem of room above it and 1 rem below
  (`globals.css`, `scroll-margin-block`).

`e2e/accessibility.spec.ts`, "zoomed in, or with the reader's own text
spacing", holds each of these: a run of words more than 2 px past an
ancestor that clips it, or past the window's side, fails it, as does a
stop hidden under the bar. The checks fail with each fix taken out.

## Phones, tablets and touch

Read in Playwright's own descriptions of an iPhone SE, an iPhone 13 (both
ways up), a Pixel 7, a Galaxy S9+ and an iPad Mini (both ways up), and a
laptop:

- **A finger's room** (WCAG 2.5.8): every target is at least 24 by 24 CSS
  px, or has room round it; a link in a run of words is let through, as the
  criterion lets it. `e2e/accessibility.spec.ts` checks every page on a
  phone and a laptop.
- **Nothing needs a drag** (WCAG 2.5.7): the book turns on a tap or a click
  on a page, its arrows and numerals, and the keyboard; the Experience
  Design slider's edge goes where it is tapped or clicked, and moves by the
  arrow keys, Page Up and Down, Home and End.
- **Nothing under anything**: a page at a time (a phone, a narrow window),
  the book's numerals have a row to themselves under it, each a whole 44 px
  target, and its arrows sit below them either side of "Tap or swipe to
  turn the page" (`Folio.module.css`, `.controls`). Between the arrows, five
  or more numerals were wider than a phone and ran under them. A longer
  book's numerals wrap, centred; none shrinks. `e2e/selected-works.spec.ts`
  checks it at 430, 390, 360 and 320 px with five, six and nine works.
  (Until 12 December 2026 the numerals sat between the arrows at every
  width.)
- **Either way up** (WCAG 1.3.4): no page asks to be turned, and a phone on
  its side reads as the 200% zoom does (above).

Emulation is not a phone: a real iPhone and Android phone, with their own
browsers and screen readers, are still a person's check.

## Films and sounds

Words heard are words to read too (WCAG 1.2.1, 1.2.2):

- **A song's lyrics.** When a track's page on Bandcamp has lyrics, the
  site reads them with the track (`src/lib/media/bandcamp.ts`) and shows
  them under its frame on the Art page, behind a "Lyrics" button
  (`art.track.lyrics`) described by the track's name, a verse to a
  paragraph. They are edited on Bandcamp. An instrumental shows none, and
  needs none.
- **A film from YouTube or Vimeo** plays in that site's own player, with
  its captions: they are added in YouTube Studio or on Vimeo, not here.
- **A film uploaded to a Field Note** plays in the browser's own player.
  Its captions are a WebVTT file (`.vtt`) put in the note as a file,
  straight after the film: the film then carries it as its captions
  (`<track kind="captions">`), in the language the file's name ends with
  (`talk.en.vtt`, `talk.fr.vtt`; English when it names none), and the
  file is not shown as a download. Several, one after another, are the
  film's languages, the first on by default.
- **A sound uploaded to a Field Note** has no captions in a browser. Its
  transcript is the words under it: a toggle straight after it, headed
  "Transcript", keeps them folded until wanted.

## Let through on purpose

Text that is pure decoration has no contrast minimum (WCAG 1.4.3,
"Incidental"). Each of these is unheard (`aria-hidden`) and drawn as a
picture is, worn or faded on purpose:

- the library stamps: the date stamps on the "Write to" slip and the
  ownership stamp ("Denot Studio, Lending Section, London"). The spec
  leaves them out of its scan (`DECORATION`);
- the postmarks and seals round the edge of a page, with their curved
  words;
- the handwriting on the flyleaf ("M Williams, London, £3.50");
- the ghost of the slider's words behind the picture;
- the marks before a callout, a toggle and a file in a Field Note.

A control that cannot be used (the book's back arrow on its first page) has
no minimum either.

The Intro's struck words ("build the thing.") hold 4.5:1 against their
paper; where the pencil stroke runs behind them, the letters cross it, as
they would a line drawn through them. That crossing is the strike, not
the ground the words are read on.

## What a person still checks

Rules find part of what can go wrong. Before a large change, and now and
then:

- a screen reader itself (VoiceOver on a Mac and an iPhone, NVDA on
  Windows, TalkBack on Android) through the home page, a case study and a
  Field Note: how what the tree holds is spoken, and whether the book's
  turning is told (the tree was read, and is held by the spec; the voices
  were not heard);
- the keyboard alone through every page, and with the phone menu open;
- zoom on a real phone and in Safari, Firefox and Edge (the spec reads
  Chromium);
- a film or a sound added in Notion, or a film on YouTube: its captions
  or transcript are hers to add ([Films and sounds](#films-and-sounds)),
  and the site cannot tell whether they say what is said;
- words over a new picture, or a new colour: measured, not guessed.
