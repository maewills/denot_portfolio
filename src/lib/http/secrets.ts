/**
 * The secrets the site checks a caller or an address against, and the one
 * way it compares them. None of them is Notion's to know: the revalidation
 * route (src/app/api/revalidate/route.ts) asks for one, the media addresses
 * (src/lib/media/media.ts) are signed with another, and the Notion webhook's
 * signature (src/lib/notion/secret.ts) is compared here too.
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

/** The secret /api/revalidate requires. Unset, the route refuses every call. */
export const revalidationSecret = (): string | undefined => process.env.REVALIDATION_SECRET?.trim() || undefined;
