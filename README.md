# Denot — denot.app

Next.js 16 (App Router) site for Denot, deployed on Vercel.

```bash
npm install
npm run dev          # http://localhost:3002
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests: analytics, Field Notes and Selected Works (Playwright, builds the site)
npm run notion:fake  # a stand-in Notion with sample notes, for working on Field Notes
npm run build
```

## Field Notes (the blog, written in Notion)

[denot.app/field-notes](https://denot.app/field-notes) is written in Notion, using
[REPO THEM](https://github.com/guttermoon/repo-them-cms)'s Notion system. To add a note:

1. In the **🎃 Denot content** database, add a row with **Kind = Post**.
2. Write it.
3. Tick **Published**.

It is on the site within a minute, or within seconds with a webhook. A future
**Published Date** schedules it. The intro line under the heading is the
`field-notes.intro` Site Copy row. Pictures, code, maths, video, tables and
the rest are drawn in the site's own style.

The site needs two Vercel settings, `NOTION_TOKEN` and `NOTION_DATABASE_ID`.
Without them, Field Notes is simply empty.
**[docs/field-notes.md](docs/field-notes.md)** covers:

- setting it up;
- every property;
- alt text;
- webhooks;
- troubleshooting.

[`.env.example`](.env.example) lists every setting.

## Selected Works (the book on the homepage)

The `#work` section is a book that fills the section: each project is a spread
(one page on a phone) and moving between projects turns a page. Visitors can
click or tap a page, drag or swipe it, use the arrow keys, or the controls
underneath. "Read the case study" opens `/work/<id>`: as a panel over the book
when clicked from the site, and as a full page when the address is opened
directly, so every study can be shared and found by search.

To add or edit a project, edit `src/data/projects.ts` (the fields are described
in `src/types/index.ts`). Nothing else needs touching: the book, the case study
panel, the `/work/<id>` pages and the sitemap all read from it.

- **Placeholder copy.** `hook`, `decisions`, `proof`, `next` and `shotCaption`
  are stand-ins, marked at the top of `projects.ts`. Replace them before launch.
- **Product screenshots.** Put images in `public/work/` and add
  `shots: { desktop: { src, alt, width, height }, phone: { ... } }` to the
  project. Until then a drawn stand-in fills the same frame.
- **Code.** `src/components/folio/` is the book (`flip-math.ts` holds the
  page-turn arithmetic, `useFlip.ts` the turn engine); `src/components/case-study/`
  is the study; `src/app/@modal/` is what makes it open as a panel.

## Analytics

Two tools, both **opt-in**: nothing loads, no cookies are set and nothing is sent until a visitor clicks **Accept All** in the cookie banner.

| Tool | Account / ID | What it gives you |
| --- | --- | --- |
| PostHog (EU Cloud) | `hello@denot.app` · project key `phc_yGAn…ot7ug` | Page views, autocaptured clicks, heatmaps, session replay (if enabled in the project), custom events |
| Google Analytics 4 | Measurement ID `G-YJCZX26GJ8` | Page views, scroll, outbound clicks, file downloads (enhanced measurement), custom events |

Everything lives in `src/lib/analytics/`:

- `config.ts`: the IDs, PostHog hosts and the list of production hostnames. The IDs are public by design, so they're in code, not in Vercel env vars, and every build gets them.
- `consent.ts`: stores the visitor's choice in `localStorage` (`analytics-consent`).
- `ga.ts`: loads gtag.js with Consent Mode v2. Analytics storage is granted on accept; ad storage, ad user data and ad personalisation are always denied.
- `index.ts`: `startAnalytics`, `stopAnalytics`, `setAnalyticsConsent`, `track(EVENTS.x, props)`, and the click tracking for conversion links.

### How it behaves

- **Production only.** Data is sent only from `denot.app` / `www.denot.app`, so local dev and Vercel preview deployments never skew the numbers. If the site gets a new domain, add it to `TRACKED_HOSTNAMES`.
- **Ad-blocker resistant.** PostHog traffic goes through `/ingest/*` on our own domain (rewrites in `next.config.ts`, handled at Vercel's edge) instead of `*.posthog.com`.
- **Withdrawable.** "Cookie settings" (footer and privacy page) reopens the banner. Choosing **Essential Only** opts out of PostHog, disables GA4 and deletes `ph_*_posthog`, `_ga` and `_ga_*` cookies straight away.
- **SPA page views.** PostHog records route changes itself (`defaults: "2026-01-30"`). GA4 relies on enhanced measurement's *page changes based on browser history events*, which is on for this property. Keep it on.

### Custom events (same name in both tools)

| Event | When | Properties |
| --- | --- | --- |
| `contact_clicked` | Any `mailto:` link | `method`, `location` (`hero` / `closing` / `footer` / page path), `label` |
| `portfolio_opened` | Any link to `/portfolio` | `location`, `label` |
| `case_study_opened` | A case study was shown, as a panel over the book or on its own page (`/work/<id>`) | `project`, `project_index`, `surface` (`panel` or `page`) |
| `work_page_turned` | A page of the Selected Works book was turned | `project`, `project_index`, `method` (`click`, `drag`, `key`, `nav`, `catchword`) |
| `before_after_slider_dragged` | Before/after slider dragged | `input` (`mouse` / `touch`) |
| `field_note_opened` | A Field Notes note was shown | `slug`, `tags` (comma-separated) |

To tag a new section for `location`, add `data-track-location="name"` to a wrapper element. To add an event, add it to `EVENTS` in `src/lib/analytics/index.ts` and call `track(EVENTS.yourEvent, {...})`. Event and property names must be snake_case and at most 40 characters (GA4's limit).

### One-time dashboard setup

- **GA4 → Admin → Events:** mark `contact_clicked` (and optionally `portfolio_opened`) as **key events** so they show up as conversions.
- **GA4 → Admin → Data streams → Web:** keep enhanced measurement on, including *page changes based on browser history events*.
- **PostHog → Project settings:** turn on *Filter out internal and test users*. Events from `localhost` are marked `$internal_or_test_user`.

### Checking it works

1. Open `https://denot.app/?analytics_debug` and click **Accept All**.
2. PostHog logs every event to the browser console. They also appear under **Activity → Live events** at eu.posthog.com.
3. GA4 events appear in **Admin → DebugView**, and in **Reports → Realtime** within about a minute.

### Tests

- `npm test` runs the unit tests in `src/lib/analytics/analytics.test.ts`: consent storage, hostname gating, PostHog/GA4 initialisation, Consent Mode signals, opt-out and cookie cleanup, event sanitising and link tracking.
- `npm run test:e2e` builds the site with `NEXT_PUBLIC_ANALYTICS_FORCE=true` (so tracking runs on localhost), serves it on port 3100 and checks real browser behaviour:
  - nothing is sent before a choice is made;
  - Accept All goes through the `/ingest` proxy and reaches GA4;
  - consent is remembered on the next visit;
  - clicks are tracked;
  - Essential Only sends nothing;
  - withdrawing consent removes the cookies;
  - accepting again works.

  By default, outgoing analytics data is intercepted and never delivered. Run `E2E_LIVE=1 npm run test:e2e` to send it to the real PostHog and GA4 and check that both accept it. The first time on a new machine, run `npx playwright install chromium`.
