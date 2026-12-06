import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/http/rate-limit";
import { refreshSite } from "@/lib/content/revalidate";
import { notionWebhookSecret } from "@/lib/notion/config";
import { secretMatches } from "@/lib/http/secrets";
import { notionSignature } from "@/lib/notion/secret";
import { logFor } from "@/lib/log/log";

const log = logFor("notion-webhook");

/**
 * Notion's integration webhooks: Field Notes follows within seconds of a note
 * being changed in Notion (docs/field-notes.md, "Updates in seconds").
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, app/api/notion-webhook).
 *
 * Setting it up (Notion → the integration → Webhooks): point a subscription
 * at https://denot.app/api/notion-webhook. Notion then POSTs a one-time
 * `verification_token` here, which is written to the server log; paste it
 * into Notion to verify the subscription, and set it as NOTION_WEBHOOK_SECRET.
 * From then on every event carries `X-Notion-Signature`, an HMAC of the raw
 * body keyed with that token, and an event without a matching one is refused.
 *
 * Once NOTION_WEBHOOK_SECRET is set, a handshake is answered but its token is
 * no longer written anywhere: to point a new subscription here, unset the
 * variable first.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** What a verification token is made of: no spaces, no line breaks. */
const TOKEN_SHAPE = /^[\w.~+/=-]{8,512}$/;

/** A Notion ID, with or without dashes. */
const NOTION_ID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const limited = rateLimit(request, { key: "notion-webhook", max: 120, windowMs: 60_000 });
  if (limited) return limited;

  // the raw bytes: the signature is over exactly what was sent
  const raw = await request.text();
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Malformed request" }, { status: 400 });
  }

  const secret = notionWebhookSecret();

  // The one-time handshake when a subscription is made: it is unsigned, and
  // the token it carries is what signs everything after it. Anybody can post
  // one, so it is printed only while the site has no secret yet (after that a
  // stranger's token would sit in the log asking to be installed), and only
  // when it is shaped like a token: a line break in it would let a stranger
  // write lines of their own into the server log.
  if (typeof body.verification_token === "string" && !request.headers.get("x-notion-signature")) {
    if (!secret && TOKEN_SHAPE.test(body.verification_token)) {
      log.info(`verification token (paste into Notion, set as NOTION_WEBHOOK_SECRET): ${body.verification_token}`);
    }
    return NextResponse.json({ received: true });
  }

  if (!secret) {
    log.error("NOTION_WEBHOOK_SECRET is not set; refusing events");
    return NextResponse.json({ message: "Webhooks are not configured" }, { status: 503 });
  }
  const given = request.headers.get("x-notion-signature") ?? "";
  if (!given || !secretMatches(given, notionSignature(raw, secret))) {
    // said as the unset secret is, so a subscription signing with another
    // token shows in the log; never the signature it sent
    log.warn(`refused an event: its x-notion-signature header was ${given ? "not signed with NOTION_WEBHOOK_SECRET" : "missing"}`);
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  const type = typeof body.type === "string" ? body.type : "";
  if (!type || /^(page|data_source|database|block|comment)\./.test(type)) {
    const entity = (body.entity ?? {}) as { id?: unknown; type?: unknown };
    const id = typeof entity.id === "string" && NOTION_ID.test(entity.id) ? entity.id : undefined;
    // an event about one page clears that page's body; anything wider (the
    // database, a block whose page it doesn't name) clears them all
    if (entity.type === "page" && id) refreshSite({ noteId: id });
    else refreshSite({ allBodies: true });
  }
  return NextResponse.json({ received: true, type });
}
