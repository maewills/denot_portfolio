# Denot's mark: the bookplate stamp

Denot's logo is the purple bookplate stamp on the site: flowers growing from
an open book, ringed by **From the library of · Denot · London**. It is the
favicon, the home-screen icon, and a set of logo files anyone can download
from `denot.app/brand/`, and it is pressed on the repo's card, the picture
GitHub shows when the repository is shared.

Every file is drawn from the stamp on the site, so the logo and the site
never drift apart: its lines and the rubber-stamp ink (`orn-ink`) are kept
once, as data (`src/lib/brand/bookplate.ts`), which the site's `Bookplate`
(`src/components/ornaments/Ornaments.tsx`) draws and
`src/lib/brand/stamp.ts` writes into the files. Only
the words are different. The site sets them in live text, and a logo file
can't rely on having the font, so they are drawn as outlines, letter by
letter along the same two arcs, in the same Ysabeau Office Bold, size and
tracking. The outlines match Chrome's own setting of the words to within a
fraction of a pixel. The one deliberate difference is centring. The logo
centres each arc of words on its ink. Chrome also counts the space after
the last letter, so on the site the words sit 1.7 units further back
along the arc, out of the stamp's 200.

## The logo files

All in `public/brand/`, so each is at `https://denot.app/brand/<name>`:

| File | What it is for |
| ---- | -------------- |
| `/brand/denot-stamp.svg` | The logo in clean lines. The master: for print, and anywhere it is drawn large |
| `/brand/denot-stamp-inked.svg` | The logo pressed in rubber-stamp ink, as on the site |
| `/brand/denot-stamp-reversed.svg` | The logo in paper colour, for dark grounds |
| `/brand/denot-stamp.png` | The clean logo, 4096 pixels square, transparent |
| `/brand/denot-stamp-inked.png` | The inked logo, 4096 pixels square, transparent |
| `/brand/denot-stamp-reversed.png` | The paper logo, 4096 pixels square, transparent |
| `/brand/denot-stamp-avatar.png` | A profile picture: the inked stamp on paper, 1024 pixels, inside the circle avatars are cut to |

`/brand/denot-stamp.png` is also the studio's logo in the site's structured
data (`LOGO` in `src/lib/site/person.ts`): search engines may show it beside
Denot. If it is renamed or redrawn at another size, change `LOGO` with it.

The ink is the site's purple, `#3d1d5c` (`--color-purple`); the paper is
`#f2e4c4` (`--color-paper`). The logo stands upright; the site tilts its
stamp 9 degrees, as if pressed by hand.

The ink filter's grain is drawn at the stamp's own scale, so the inked
logo at 4096 pixels is the site's stamp enlarged: its dry patches grow
with it. Use the clean logo where it should be crisp at any size.

## The site's icons

| File | What it is for |
| ---- | -------------- |
| `src/app/icon.svg` | The favicon, in browsers that take SVG (Chrome, Firefox, Edge) |
| `src/app/favicon.ico` | The favicon everywhere else (Safari, old browsers, bookmarks): 16, 32 and 48 pixels |
| `src/app/apple-icon.png` | The icon on an iPhone or iPad home screen, 180 pixels |
| `/brand/icon-192.png`, `/brand/icon-512.png` | The icon on an Android home screen, or a site installed from the browser |
| `/brand/icon-maskable-512.png` | The same, for home screens that cut icons to a shape of their own: the stamp keeps inside the middle 80% |

Next.js writes the `<link>`s for the three in `src/app` itself, from their
file names; `src/app/manifest.ts` (the web app manifest) lists the
home-screen icons, names the site Denot, and opens it in the browser.

At 16 pixels the stamp's words are a grey blur, so the favicons carry the
**mark**: the seal's ring round the book and its flowers, drawn larger and
bolder, on a disc of paper that reads on light and dark tab bars alike.
The speckle (the loose dots and sparkles) is left off; at that size it is
only dust. Its proportions are `MARK` in `src/lib/brand/stamp.ts`. The
home-screen icons are big enough for the whole stamp, words and all.

## The repo's card

`/brand/denot-social-preview.jpg` is the picture GitHub shows when the
repository is shared: its social preview, 1280 by 640. It is the home
page's first screen in autumn, the site's own season: the hero's landscape
under its paper wash, graded and washed as the site does it in autumn
(`--hero-grade` and the wash's colours in `season-tokens.css`). Over it sit
the site's address between two fleurons, the hero's title, **Denot**, and
the line under it, **AppCraft for the strange.**, in Ysabeau Office and
Fraunces at the hero's weights and tracking; the season picker's four
glyphs (`src/lib/season/glyphs.tsx`) as the nav shows them in autumn, the
maple leaf in purple with the orange dot under it and the rest in faded
ash; and the inked stamp, tilted 9 degrees as on the hero. Everything that
matters stays 40 pixels in from each edge, where GitHub asks, so a preview
cut to another shape still shows it.

It carries only words that read the same everywhere. The hero's prehead and
the paragraph under it are left off: Notion holds them twice (their Site
Copy rows and the Home page's body), and the site shows whichever line was
edited last, so a picture made once could say the wrong one.

GitHub takes the picture by hand, not from the repo: in the repository,
**Settings**, **General**, **Social preview**, **Edit**, **Upload an
image**, and choose `public/brand/denot-social-preview.jpg`. Upload it again
whenever it is redrawn.

It is a JPEG, at quality 90 with its colour kept at full detail so the type
keeps its edges, about 145 KB: as a lossless PNG the painting is 1.5 MB, past
GitHub's 1 MB limit. `src/lib/brand/card.ts` draws it, and `npm run brand`
writes it with the logo files and redraws it when the landscape, autumn's
grade or wash, the stamp or the words change. Its words are outlines, like
the stamp's (below): `src/lib/brand/card.json` names each line's Site Copy
slot and type, and Fraunces is cut at its optical size for the line's size,
as a browser sets it, from a file Google Fonts makes for that exact size.
The outlines match Chrome's own setting of the same words to the pixel.

## Changing the stamp

Change the `Bookplate` as you like; then draw the files again:

```bash
npm run brand
```

It takes about ten seconds. Pictures are drawn by Chromium, the browser
the site's stamp is drawn in, so their ink is the site's ink: the one the
end-to-end tests use (`npx playwright install chromium`).
`npm run brand -- --check` changes nothing and fails on a file that is
missing or stale. Commit the files with the code.
`src/lib/brand/manifest.json` notes what each picture was drawn from, and
`src/lib/brand/brand.test.ts` fails on any file the stamp has moved on
from, with what to run.

When the stamp's **words** change (`ex.bookplate.top` and
`ex.bookplate.bottom` in `src/lib/copy/site-copy.ts`), or its arcs
(`BOOKPLATE_ARCS` in `src/lib/brand/bookplate.ts`), or its type
(`.bookplate text` in `globals.css`), or the card's words (`links.ui.home`,
`hero.title`, `hero.subtitle`) or type (`src/lib/brand/card.json`), outline
the lettering first:

```bash
pip install -r scripts/requirements.txt
python3 scripts/brand-lettering.py
npm run brand
```

The pinned versions in `scripts/requirements.txt` cut the outlines exactly
as committed, so running it again changes nothing that has not moved.
`brand-lettering.py` reads the words, arcs and type from the site, fetches
Ysabeau Office at the stamp's weight from Google Fonts (or takes
`--font path/to/YsabeauOffice-Bold.ttf`), sets the words with HarfBuzz
(kerning on, ligatures off, as a browser does with tracking), and writes
each arc's outlines to `src/lib/brand/lettering.json`, then the card's
three lines, each set straight along its baseline in its own face. The
test says when the lettering no longer matches the stamp or the card. The site serves its own copy of
the family (`src/app/fonts.ts`, which next/font takes from Google Fonts at
build time); the script still fetches the TTF from Google Fonts, the same
family at the same weight, so the logo and the stamp are set from the same
outlines.

The logo and the card carry their words as they ship in the code. Words
changed in Notion change the site, not the pictures: put them in
`site-copy.ts` and run the two commands above to change the pictures too.
