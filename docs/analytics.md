# Analytics

What the site counts, how a visitor's choice is kept, every custom event, the
one-time setup in each tool's dashboard, how to check it works, how to tell
who reloaded a page, and the tests that hold all of it.

Two tools, both **opt-in**: nothing loads, no cookies are set and nothing is sent until a visitor clicks **Accept All** in the cookie banner.

| Tool | Account / ID | What it gives you |
| --- | --- | --- |
| PostHog (EU Cloud) | `hello@denot.app` · project key `phc_yGAn…ot7ug` | Page views, autocaptured clicks, heatmaps, session replay (if enabled in the project), custom events |
| Google Analytics 4 | Measurement ID `G-YJCZX26GJ8` | Page views, scroll, outbound clicks, file downloads (enhanced measurement), custom events |

Everything lives in `src/lib/analytics/`:

- `config.ts`: the IDs, PostHog hosts and the list of production hostnames. The IDs are public by design, so they're in code, not in Vercel env vars, and every build gets them.
- `consent.ts`: stores the visitor's choice in `localStorage` (`analytics-consent`).
- `ga.ts`: loads gtag.js with Consent Mode v2. Analytics storage is granted on accept; ad storage, ad user data and ad personalisation are always denied.
- `google-guard.ts`: closes the page to Google's tag the moment consent is withdrawn. gtag.js keeps sending without asking the `dataLayer` (its reports on itself, `/a` and `/td`, about one load in two hundred, and a last one as the page goes), and `ga-disable` stops only GA4's own hits, so the guard drops every request for Google's tag hosts at the browser's ways of sending (`sendBeacon`, `fetch`, and an image, script or frame's `src`) until the visitor accepts again. The site's own requests and its films (YouTube) pass.
- `posthog-storage.ts`: `isPostHogStorageKey`, which recognises every cookie and storage key posthog-js writes, so withdrawal can remove them all.
- `index.ts`: `startAnalytics`, `stopAnalytics`, `setAnalyticsConsent`, `track(EVENTS.x, props)`, the click tracking for conversion links, and `syncConsentFromStorage` (cross-tab sync).
- `leaving.ts`: how a page went, as far as the page itself can tell: who took it away (the Navigation API's `navigate` event, with the calls that asked when it was code in the page) and what the visitor's own hands were doing (a reload key, the pointer gone up to the browser's buttons).
- `reloads.ts`: `watchReloads`, started by `AnalyticsProvider` on every page. A page that came by a reload says how the page before it went (`page_reloaded`); see [Why did a page reload?](#why-did-a-page-reload).

## How it behaves

- **Production only.** Data is sent only from `denot.app` / `www.denot.app`, so local dev and Vercel preview deployments never skew the numbers. If the site gets a new domain, add it to `TRACKED_HOSTNAMES`.
- **Ad-blocker resistant.** PostHog traffic goes through `/ingest/*` on our own domain (rewrites in `next.config.ts`, handled at Vercel's edge) instead of `*.posthog.com`. Only the paths posthog-js sends are passed on; PostHog's private API and other projects' scripts are the site's 404 ([docs/performance.md](performance.md#the-analytics-proxy)).
- **Withdrawable.** "Cookie settings" (footer and privacy page) reopens the banner. Choosing **Essential Only** opts out of PostHog, stops its session replay, disables GA4, and deletes the `ph_<key>_posthog`, `_ga` and `_ga_*` cookies straight away. It also deletes everything PostHog keeps in localStorage and sessionStorage, including its own opt-out flag. Only the visitor's choice (`analytics-consent`, `cookie-consent`) stays. Nothing is set again on later visits. From that moment nothing more reaches Google from the page, not even what gtag.js had queued or its reports on itself (`google-guard.ts`). PostHog's last batch can still leave, through `/ingest`, with what it recorded while consent stood (the click on "Cookie settings" among it).
- **Every open tab.** A choice made in one tab applies to the site's other open tabs too (`storage` event in `AnalyticsProvider`), so a forgotten tab can't keep tracking or recreate the cookies.
- **PostHog starts opted out.** It's initialised with `opt_out_capturing_by_default` and `opt_out_persistence_by_default`, then opted in explicitly once the visitor has accepted. While it is opted out, PostHog's persistence is switched off: it deletes its cookie and storage, and every later write does nothing. **Keep both flags.** Without them, session replay keeps running after opt-out and rewrites the `ph_<key>_posthog` cookie (a fresh session id) on the next change to the page, right after it was deleted. Upgrading posthog-js doesn't change this; it behaves the same in current releases.
- **SPA page views.** PostHog records route changes itself (`defaults: "2026-01-30"`). GA4 relies on enhanced measurement's *page changes based on browser history events*, which is on for this property. Keep it on.

## Custom events (same name in both tools)

| Event | When | Properties |
| --- | --- | --- |
| `contact_clicked` | Any `mailto:` link | `method`, `location` (`hero` / `closing` / `footer` / page path), `label` |
| `portfolio_opened` | Any link to the Work page, `/work` (or `/portfolio`, which redirects there) | `location`, `label` |
| `case_study_opened` | A case study was shown, as a panel over the book or the Work page, or on its own page (`/work/<id>`) | `project`, `project_index`, `surface` (`panel` or `page`), `kind` (`study`: a Selected Work study; `entry`: the rest of the work) |
| `work_page_turned` | A page of the Selected Work book was turned | `project`, `project_index`, `method` (`click`, `drag`, `key`, `nav`, `catchword`) |
| `before_after_slider_dragged` | Before/after slider dragged | `input` (`mouse` / `touch`) |
| `season_changed` | A season picked in the nav or the opening bookmark | `season`, `from`, `source` (`picker` / `prompt`) |
| `decorations_toggled` | Festive turned on or off with the lightbulb in the corner | `on`, `season`, `source` (`picker`) |
| `season_prompt_shown` | The opening bookmark was shown | `outside` (today's season for the visitor) |
| `season_prompt_closed` | The opening bookmark was put away | `how` (answered: `switched`, a season chosen with its switch or the picker, or `escape`; or, when the visitor went on browsing, `clicked_away` / `scrolled` / `tabbed_away`, the action that rolled it up (the third, once it had been out 8 s), or `left_page`: another page, a reload or the tab closed), `out_ms` (how long it had been out) and `actions` (the visitor's scrolls, clicks elsewhere and Tabs out of it meanwhile). With `left_page`, how the page went, as far as it can tell (`src/lib/analytics/leaving.ts`): `left_by` (`script`: the page's own code, with `left_from`, where it asked; `link`; `history`: Back or Forward within the page; `browser`: its reload button or keys, a trackpad's pull, the tab closed; `unknown`: no Navigation API), `left_as` (`reload`, `push`, `replace`, `traverse`), `pulled_down` (a trackpad pull down at the top just before) and `drops_again` (true when `out_ms` was under 5 s, before it could be read: it drops again on the next load, once) |
| `page_reloaded` | A page loaded by a reload, saying how the page before it went (kept from one to the other in `sessionStorage`, `denot-left`) | `left_by`, `left_as`, `left_from`, `pulled_down` (as for `season_prompt_closed`), `reload_key` (F5, or R with Command or Control, in the 10 s before), `pointer` (`in` the page, gone from it through the `top` edge towards the browser's buttons, `out` another way, or `unseen`), `focused` (the page had the keyboard), `idle_ms` (since the visitor last pressed, clicked, typed or turned the wheel), `visible` (it was the tab in front), `lived_ms` (how long the page had been there). Read them with [Why did a page reload?](#why-did-a-page-reload) |
| `field_note_opened` | A Field Notes note was shown | `slug`, `tags` (comma-separated) |
| `social_clicked` | A link to one of Megan's profiles (any link with `data-social`), the footer's icons included, and the buttons of the Art page's chapters on her YouTube channel, her Bandcamp and her Etsy shop (a chapter added in Notion counts under its Link's host) | `network` (`github` / `linkedin` / `threads` / `bluesky` / `youtube` / `bandcamp` / `etsy`), `location` |
| `support_clicked` | A link with `data-support`: a tipping button on `/sponsor` (Ko-fi's opens Ko-fi's panel in a popup), "Sponsor REPO THEM" there and "Sponsor this project" on REPO THEM's case study (GitHub Sponsors), a "get involved" button (on `/sponsor` or a case study), the line under a Field Note | `method` (`kofi` / `githubsponsors` / `involved` / `page`; `kofi-panel` until December 2026, the Ko-fi panel's own button, now gone), `project` (for GitHub Sponsors from a project, getting involved), `location` |
| `link_in_bio_clicked` | A button on `/links` | `label`, `position` (1 is the top button) |

To tag a new section for `location`, add `data-track-location="name"` to a wrapper element. To add an event, add it to `EVENTS` in `src/lib/analytics/index.ts` and call `track(EVENTS.yourEvent, {...})`. Event and property names must be snake_case and at most 40 characters (GA4's limit).

## One-time dashboard setup

- **GA4 → Admin → Events:** mark `contact_clicked` (and optionally `portfolio_opened`) as **key events** so they show up as conversions.
- **GA4 → Admin → Data streams → Web:** keep enhanced measurement on, including *page changes based on browser history events*.
- **PostHog → Project settings:** turn on *Filter out internal and test users*. Events from `localhost` are marked `$internal_or_test_user`.

## Checking it works

1. Open `https://denot.app/?analytics_debug` and click **Accept All**.
2. PostHog logs every event to the browser console. They also appear under **Activity → Live events** at eu.posthog.com.
3. GA4 events appear in **Admin → DebugView**, and in **Reports → Realtime** within about a minute.

## Why did a page reload?

A page is never told who reloads it. So every page keeps watch while it is there (`leaving.ts`), and as it goes leaves what it saw for the page that loads next (`reloads.ts`: in `sessionStorage`, which a reload keeps; only with analytics accepted; taken out again by the very next page). A page that came by a reload sends it as `page_reloaded`. In PostHog: **Activity → Live events**, or filter events by `page_reloaded`.

| `left_by` | With | Who reloaded the page |
| --- | --- | --- |
| `script` | `left_from` naming the site's own code, e.g. `Object.startAgain` | The site: a change of season on the home page starts the page again (`src/lib/season/store.ts`). The only reload the site itself asks for |
| `script` | `left_from` with another origin: `chrome-extension://<id>/file.js`, a host, or `<anonymous>` (code with no file) | A script put into the page: a browser extension's (look its id up at `chrome://extensions`), a third-party tool's, or one typed in the console |
| `script` | no `left_from` | Asked for from where the page cannot see: a browser extension's own content script, or a `<meta http-equiv="refresh">` |
| `browser` | `reload_key` true | The visitor, from the keyboard |
| `browser` | `pointer` `top` | The visitor, most likely: the pointer had gone up to the browser's own buttons |
| `browser` | `pointer` `in`, `focused` true, `reload_key` false | Not the page, and not a reload key or the browser's buttons: the pointer was on the page and the page had the keyboard. An extension reloading the tab from its background (`chrome.tabs.reload`), the developer tools, the browser itself, or a way of asking the page never sees (its own right-click menu's Reload, a Touch Bar) |
| `browser` | anything else | The hands cannot tell. The pointer can reach the reload button without crossing the page's top edge: from another window, or before it ever came over a page just loaded (`out`, `unseen`). And a reload key pressed while the address bar has the keyboard never reaches the page (`focused` false). Read `idle_ms` and `lived_ms` with it |
| `unknown` | | A browser without the Navigation API (older Safari and Firefox): only the hands can be read |

The `script` rows, the reload key, the `top` pointer and an extension's background were each checked in a real Chrome with a real extension, real key presses and a real click on the reload button. `e2e/reload-causes.spec.ts` keeps the extension's three ways checked (it loads one into Chromium), and `e2e/analytics.spec.ts` the page's own side. To rule extensions in or out by hand, load the page in a private window: they do not run there unless allowed to.

## Tests

- `npm test` runs the unit tests:
  - `src/lib/analytics/analytics.test.ts` (posthog-js mocked): consent storage, hostname gating, PostHog/GA4 initialisation, Consent Mode signals, opt-out and storage cleanup, cross-tab sync, event sanitising and link tracking, and that withdrawing closes the page to Google before gtag.js hears of it.
  - `src/lib/analytics/google-guard.test.ts`: which addresses are Google's tag (and which are not: the site, its films, Google Fonts, look-alike hosts), and that each way of sending drops them while closed and lets everything else through.
  - `src/lib/analytics/posthog-consent.test.ts` (the **real** posthog-js in jsdom, network stubbed): Accept → Essential Only → Accept again. It checks what PostHog itself leaves in cookies, localStorage and sessionStorage, including after it tries to write again (session-id updates the way replay makes them).
  - `src/lib/analytics/leaving.test.ts` and `reloads.test.ts`: how a page went (who took it, where its code asked, the visitor's hands), and what a reloaded page says of the page before it: once, only after a reload of the same page moments ago, only with analytics accepted.
- `npm run test:e2e` builds the site with `NEXT_PUBLIC_ANALYTICS_FORCE=true` (so tracking runs on localhost), serves it on port 3100 and checks real browser behaviour:
  - nothing is sent before a choice is made;
  - Accept All goes through the `/ingest` proxy and reaches GA4;
  - consent is remembered on the next visit;
  - clicks are tracked;
  - Essential Only sends nothing;
  - withdrawing consent removes the cookies and PostHog's storage, and they stay gone (also after a reload);
  - withdrawing in one tab stops analytics in the site's other open tabs;
  - once consent is withdrawn nothing more reaches Google from that page, gtag.js's reports on itself included (`?gtm_latency=1` has it send them on every load, not one in two hundred);
  - accepting again works;
  - what a page sends as it goes (a reload, a link out) reaches neither PostHog nor GA4;
  - a page that was reloaded says how it came about (`page_reloaded`): the browser's reload, the page's own code with where it asked, a reload key; nothing after a link or Back, and nothing kept or said without analytics accepted;
  - a real browser extension reloading the page reads three ways, by how it did it: from its own script, from its background, from a script it put into the page (`e2e/reload-causes.spec.ts`, which needs the full Chromium that `npx playwright install chromium` brings).

  By default, outgoing analytics data is intercepted and never delivered. In the browser, Playwright's `page.route` answers it. But Chromium sends what a page sends as it goes (sendBeacon and keepalive requests: `$pageleave`, session replay, the bookmark's `left_page`) past `page.route`. So the test build's `/ingest` goes to a stand-in PostHog (`e2e/support/fake-posthog.mts`, set by `POSTHOG_INGEST_STAND_IN`). The tests read back from the stand-in what pages said as they went, and a page that is going sends GA4 nothing (`e2e/support/analytics.ts`). A request still unanswered as its page goes is sent again by PostHog, so one event can be heard by both: `everySent()` keeps one per `uuid`, as PostHog does. A test that is not about the cookie banner or the season bookmark starts as a `returning()` visitor (`e2e/support/visitor.ts`), who has answered both: the banner comes a second after a page loads, so a test that looks for it once can miss it and have it come up over its next click, and answering it on the page brings the bookmark down a moment later. Run `E2E_LIVE=1 npm run test:e2e` to send it all to the real PostHog and GA4 and check that both accept it. The first time on a new machine, run `npx playwright install chromium`.
