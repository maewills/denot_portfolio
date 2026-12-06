import { createHmac } from "node:crypto";

/**
 * A Notion webhook's signature: `sha256=` and the hex HMAC-SHA256 of the
 * raw request body, keyed with the subscription's verification token. It is
 * compared as every secret is (`secretMatches`, src/lib/http/secrets.ts).
 * Node's crypto only, so tests load it.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/secret.ts).
 */
export function notionSignature(rawBody: string, token: string): string {
  return `sha256=${createHmac("sha256", token).update(rawBody).digest("hex")}`;
}
