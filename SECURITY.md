# Security

Found a security problem with denot.app or this code? Please tell me
privately first, so it can be fixed before anyone else knows about it.

## Reporting it

Use GitHub's private form:
[Report a vulnerability](https://github.com/maewills/denot_portfolio/security/advisories/new)
(Security tab). Only you and I can see it. Or email **hello@denot.app**.
Either way, say:

- what you found and where (a page, a route or a file);
- how to make it happen;
- what someone could do with it.

Please don't open a public issue or pull request about it. I'll reply
within a week, tell you how the fix is going, and credit you in it if you'd
like.

## What's covered

- The live site, [denot.app](https://denot.app), and its routes: the API
  (`/api/revalidate`, `/api/notion-webhook`), the picture route (`/media`)
  and the analytics proxy (`/ingest`).
- The code in this repository.

Not covered: the services the site uses (Notion, Vercel, PostHog, Google
Analytics, Bandcamp); report a problem with one of those to its makers.
Nor are a scanner's findings with no way to show them, or flooding the site
with requests.

## Versions

Only what's live: the `main` branch, as deployed to denot.app. There are no
releases to patch.

## What's already in place

The security headers, the analytics proxy and the picture route's checks
are in [docs/performance.md](docs/performance.md). The last review is
[maewills/denot_portfolio#116](https://github.com/maewills/denot_portfolio/pull/116):
each finding fixed, with a test shown to catch it.
