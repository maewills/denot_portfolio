# Type

Three typefaces, all served from denot.app itself: **Fraunces** for display,
**Ysabeau Office** for body and UI, and **Reenie Beanie** for the few
pencilled words. They are declared in **`src/app/fonts.ts`** with
`next/font/google`, which fetches them from Google Fonts once, at build time,
and ships the files with the site (`/_next/static/media/`). No visitor's
browser asks Google for anything, so no visitor's IP address goes to Google,
and a slow connection to Google can no longer hold a page up.

- `fonts.ts` puts a CSS variable for each on `<html>`. The theme's tokens in
  `src/app/globals.css` (`--font-display`, `--font-sans`, `--font-hand`)
  name the variable first, then the family by name. Set type with the
  tokens, never a family name: a test fails on one.
- Fraunces keeps its optical size axis (`opsz`, which the title's flight
  sets), and both faces keep their italics. Its softness axis (`SOFT`) is
  left out: nothing sets it, and without it Fraunces' files weigh half as
  much for the same pixels (a test fails if something starts setting it). To
  add a weight, style or axis, change the call in `fonts.ts`; the next build
  fetches it.
- The build has to reach Google Fonts (Vercel's does). Visitors never do.

Tests: `src/app/fonts.test.ts` (what the build fetches),
`src/app/typography.test.ts` (the tokens and the rules that set type), and
"the fonts" in `e2e/site-pages.spec.ts` (no request to Google from `/`,
`/about` or `/field-notes`, and the axes still work).
