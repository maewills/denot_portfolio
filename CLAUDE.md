# Working on this repo

## Hard rule: the owner's Notion writes always win

Notion (the **🎃 Denot content** database) is the source of every word and
picture on the site. The code's words are only the fallback.

- Never write the code's words, the live site's words, or your own over a
  value in Notion: no "syncing Notion to match the site", no seeding over
  existing rows, no tidying her rows, titles, page bodies or properties.
- Data flows Notion → code only. To change what the site says, change the
  code's fallback or ask her to edit Notion.
- Before any Notion write she has asked for, check the page's version history
  and leave every value she wrote untouched unless she named it.
- If Notion and the code disagree, Notion is right. Report the difference; do
  not "fix" Notion.
- A Work row's page body is her story for that work and wins over its fields,
  its Site Copy rows and the code (docs/site-copy.md, "A piece of work's own row").
  Its Text holds its pictures' alt text and caption, its credit and its
  link's words, and wins over their Site Copy rows and the code.
- An Art row's Title, Description and page body are its chapter's words, and
  its Link, its Text's `Link:` line and a film on its page its button and
  film; they win over the Art page's row, its Site Copy rows and the code
  (docs/site-copy.md, "Art"). Seeding never adds a Site Copy row for a slot a
  Work or Art row fills.
- A ticked Work or Art row whose Slug the code does not have is new work, or
  a new chapter, shown from the row itself (docs/site-copy.md, "Adding work
  or a chapter from Notion"): a row she adds is live once ticked.
- A Page row's page body and a slot's Site Copy row: the newest edit wins,
  line by line (docs/site-copy.md, "A page's own row").
- Never create a row or start a page body (`npm run notion:page-body`) unless
  she asks for that one. Words written for her hold the day they were
  written, and once stood over her later Site Copy edits.

## Working rules

- No em dashes in code, docs or site words (tests write it as the escape `\u2014`).
- Run `npx tsc --noEmit`, `npx vitest run` and `npm run lint` before pushing.
- For a change to a page, its motion or how Notion is read, also run
  `npm run test:e2e -- --trace off` (it builds the site against stand-in
  Notion and PostHog; no account needed). CI (`.github/workflows/checks.yml`)
  runs the first three on every pull request and every push to main, and
  the end-to-end suite on pull requests and nightly.
