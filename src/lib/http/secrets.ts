/**
 * Every secret the site checks a caller or an address against, and the one
 * way it compares them: the revalidation route (src/app/api/revalidate/route.ts)
 * asks for one, the media addresses (src/lib/media/media.ts) are signed with
 * another, and the Notion webhook (src/app/api/notion-webhook/route.ts)
 * checks each event's signature (src/lib/notion/secret.ts) against a third.
 *
 * Read through functions rather than captured in constants, so a test can set
 * a variable after import. Node's crypto only, so tests load it.
 */
import { timingSafeEqual } from "node:crypto";

/**
 * Comparing secrets and signatures in constant time, so a caller cannot
 * narrow one down a byte at a time by measuring how long a comparison took.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/secret.ts).
 */
export function secretMatches(given: string | Buffer, expected: string | Buffer): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * What the site's /media addresses are signed from (src/lib/media/media.ts):
 * MEDIA_SIGNING_KEY, or else the Notion token as the variable holds it. The
 * token is taken as written, not cleaned as the Notion layer cleans it: the
 * key need only be the same each time, and a change in how it is read would
 * retire every address already printed.
 */
export const mediaSigningSecret = (): string | undefined => process.env.MEDIA_SIGNING_KEY?.trim() || process.env.NOTION_TOKEN?.trim() || undefined;

/** The verification token Notion sends when an integration webhook is
 *  created; every event after it is signed with it. Unset, the webhook route
 *  refuses events, and logs the token a handshake sends so it can be set;
 *  once set, no handshake's token is logged. */
export const notionWebhookSecret = (): string | undefined => process.env.NOTION_WEBHOOK_SECRET?.trim() || undefined;

/** The secret /api/revalidate requires. Unset, the route refuses every call. */
export const revalidationSecret = (): string | undefined => process.env.REVALIDATION_SECRET?.trim() || undefined;
