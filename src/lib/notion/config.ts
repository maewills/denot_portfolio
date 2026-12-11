/**
 * The environment the Notion layer reads: its token, its database and where
 * it asks. The secrets a caller is checked against, the Notion webhook's
 * among them, are src/lib/http/secrets.ts's.
 *
 * Nothing here runs at import or throws: the site works with no credentials
 * at all (Field Notes is then simply empty), so a missing token is reported
 * by the code that needs one, once, in production.
 *
 * Read through functions rather than captured in constants, so a test can set
 * a variable after import.
 */
import { errorText } from "@/lib/log/log";

/** The Notion integration's token (notion.so/profile/integrations). Read
 *  content is all the site needs. Server-only: never NEXT_PUBLIC_. */
export const notionToken = (): string | undefined => cleanToken(process.env.NOTION_TOKEN);

/** The token `npm run notion:seed-copy` adds rows with: NOTION_SEED_TOKEN, an
 *  integration that may also insert content, so the site's own stays
 *  read-only; else the site's. Cleaned as the site's is. */
export const seedToken = (): string | undefined => cleanToken(process.env.NOTION_SEED_TOKEN) ?? notionToken();

/** A token as pasted, without what rides along: invisible characters, quotes
 *  and a "Bearer " in front. */
export function cleanToken(raw: string | undefined): string | undefined {
  const value = raw
    ?.replace(/[\u200B-\u200D\u2060\uFEFF\u00A0\u00AD]/g, "")
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/^bearer\s+/i, "")
    .trim();
  return value || undefined;
}

/**
 * The Field Notes database, as its ID or as the link copied from Notion
 * (Share → Copy link). The 32 hex characters are pulled out of either, so
 * pasting the whole link works.
 */
export function notionDatabaseId(): string | undefined {
  return notionId(process.env.NOTION_DATABASE_ID);
}

/** A Notion ID without its dashes, as Notion's links and the site's tags
 *  and media addresses write it. IDs arrive both ways, so two are compared
 *  undashed. `notionId` gives the dashed form. */
export const undashedId = (id: string): string => id.replace(/-/g, "");

/** A Notion ID out of an ID, a dashed UUID or a URL that ends in one. */
export function notionId(raw: string | undefined): string | undefined {
  // Invisible characters (zero-width spaces and joiners, byte-order marks,
  // non-breaking spaces) ride along when a link is copied from Notion or a
  // chat app; quotes are sometimes pasted round the value. Neither is part of it.
  const value = raw
    ?.replace(/[\u200B-\u200D\u2060\uFEFF\u00A0\u00AD]/g, "")
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .trim();
  if (!value) return undefined;
  // A URL's "?v=" (a view) and "#" come after the ID, so they go first.
  const path = value.split(/[?#]/)[0];
  // A dashed UUID anywhere, the last one winning; else the last run of 32 hex
  // characters that is not part of a longer one. A page's slug comes before
  // its ID in a Notion URL ("My-Database-1f16…"), and a slug can be hex too,
  // so the last wins.
  const dashed = path.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi);
  const runs = path.match(/(?<![0-9a-f])[0-9a-f]{32}(?![0-9a-f])/gi);
  const hex = dashed ? undashedId(dashed[dashed.length - 1]) : runs?.[runs.length - 1];
  if (!hex) return undefined;
  const h = hex.toLowerCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** A value as it can be printed in a log: every character outside plain
 *  printable ASCII spelled out, so an invisible one shows. */
export const printable = (value: string): string =>
  value.replace(/[^\x20-\x7E]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

/**
 * What was asked of Notion, which decides what its "not found" means: the
 * database (the integration is not connected to it), one page or block (it
 * is gone), or, from a script that asks for several, any of them.
 */
export type NotionAsked = "database" | "page" | "block" | "anything";

const CONNECT = "In Notion open the database, ••• → Connections, and add the integration.";

/** What Notion's "not found" means, for what was asked. */
function notFoundText(asked: NotionAsked, error: unknown): string {
  if (asked === "database") return `Notion can't find the database with this token: the integration isn't connected to it. ${CONNECT}`;
  if (asked === "anything")
    return `Notion can't find what was asked for (${errorText(error)}). If that is the database, the integration isn't connected to it: ${CONNECT}`;
  return `Notion can't find the ${asked} (${errorText(error)}): it has been deleted or moved to the trash, or sits outside what the integration is connected to.`;
}

/** The fields a failed request to Notion says what went wrong with: the
 *  HTTP status it answered and Notion's code (`object_not_found`, or the
 *  client's own `notionhq_client_request_timeout`). The one place an error's
 *  shape is read; either is undefined when the error has none. */
export function notionErrorFields(error: unknown): { status?: number; code?: string } {
  const { status, code } = (error ?? {}) as { status?: unknown; code?: unknown };
  return { ...(typeof status === "number" ? { status } : {}), ...(typeof code === "string" ? { code } : {}) };
}

/**
 * What Notion's refusal means, in words to act on, or undefined for any other
 * error. `asked`: what the request was for, which decides what a "not found"
 * means. Never includes the token.
 */
export function notionRefusal(error: unknown, asked: NotionAsked): string | undefined {
  const { status, code } = notionErrorFields(error);
  if (status === 401 || code === "unauthorized")
    return "Notion refused NOTION_TOKEN (unauthorized): the secret is wrong, revoked or regenerated. Copy the integration's secret again from notion.so/profile/integrations, set NOTION_TOKEN in Vercel and redeploy.";
  if (isNotionNotFound(error)) return notFoundText(asked, error);
  if (status === 403 || code === "restricted_resource")
    return "Notion's integration doesn't have Read content: turn it on at notion.so/profile/integrations.";
  return undefined;
}

/**
 * Whether Notion said what was asked for is not there. Asking for the
 * database, that means the integration is not connected to it
 * (`notionRefusal` says how to fix it); asking for one page or block, it
 * means that page or block is gone, which is an answer, not a fault.
 */
export function isNotionNotFound(error: unknown): boolean {
  const { status, code } = notionErrorFields(error);
  return status === 404 || code === "object_not_found";
}

/** What went wrong asking Notion for `asked`, in words: what to do about a
 *  refusal, or else what the error says. Never includes the token. */
export const notionErrorText = (error: unknown, asked: NotionAsked): string => notionRefusal(error, asked) ?? errorText(error);

/** Both halves of the Notion connection are set. Without them an empty
 *  Field Notes is the expected answer, not a failure worth logging. */
export const notionConfigured = (): boolean => Boolean(notionToken() && notionDatabaseId());

/**
 * What is wrong with the Notion connection, in words, or undefined when
 * nothing is. Names the variable and, for the token, how long it is, never
 * its value, so it is safe in a log. The database ID, which is no secret, is
 * shown as it was set.
 */
export function notionSetupProblem(): string | undefined {
  const where = `this deployment (environment: ${process.env.VERCEL_ENV?.trim() || process.env.NODE_ENV || "unknown"})`;
  const token = notionToken();
  if (!token) return `NOTION_TOKEN is not set for ${where}. In Vercel, check it is ticked for this environment, then redeploy.`;
  if (!/^(ntn_|secret_)/.test(token))
    return `NOTION_TOKEN for ${where} doesn't look like a Notion integration secret (${token.length} characters; it should start ntn_ or secret_). Copy it again from notion.so/profile/integrations.`;
  const raw = process.env.NOTION_DATABASE_ID?.trim();
  if (!raw) return `NOTION_DATABASE_ID is not set for ${where}. In Vercel, check it is ticked for this environment, then redeploy.`;
  if (!notionDatabaseId())
    // the database's ID is not a secret (it opens nothing without the token), so it is shown
    return `NOTION_DATABASE_ID is set for ${where} but has no Notion ID in it. It reads "${printable(raw)}" (${raw.length} characters). Paste the 32-character ID from the database's link (Share → Copy link) again.`;
  return undefined;
}

/**
 * A stand-in for api.notion.com, for the end-to-end tests
 * (e2e/support/fake-notion.mts), which also serves the stand-in's files. Never
 * set it on a live deployment: the site would read its notes from wherever
 * it points.
 */
export const notionApiBaseUrl = (): string | undefined =>
  process.env.NOTION_API_BASE_URL?.trim().replace(/\/+$/, "") || undefined;
