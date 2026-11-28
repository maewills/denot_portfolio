import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/field-notes/rate-limit";
import { refreshFieldNotes } from "@/lib/field-notes/revalidate";
import { revalidationSecret } from "@/lib/notion/config";
import { secretMatches } from "@/lib/notion/secret";

/**
 * Refresh Field Notes now rather than within the minute. Called by a Notion
 * database automation ("Send webhook", with the secret as an
 * `x-revalidation-secret` header), or by hand:
 *
 *     curl -X POST https://denot.app/api/revalidate -H "x-revalidation-secret: …"
 *
 * Ported from REPO THEM (github.com/guttermoon/repo-them-cms, app/api/revalidate).
 * The check fails closed: with REVALIDATION_SECRET unset the route refuses
 * everything, and a request without the secret is refused.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, { key: "revalidate", max: 20, windowMs: 60_000 });
  if (limited) return limited;

  const expected = revalidationSecret();
  if (!expected) {
    console.error("[revalidate] REVALIDATION_SECRET is not set; refusing");
    return NextResponse.json({ message: "Revalidation is not configured" }, { status: 503 });
  }

  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse((await request.text()) || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    // a body that is not JSON (or none): the header alone decides
  }
  const given = request.headers.get("x-revalidation-secret") ?? (typeof body.secret === "string" ? body.secret : "");
  if (!given || !secretMatches(given, expected)) return NextResponse.json({ message: "Invalid secret" }, { status: 401 });

  refreshFieldNotes({ allBodies: true });
  return NextResponse.json({ revalidated: true });
}

export async function GET() {
  return NextResponse.json({ message: "Revalidation endpoint. POST with the revalidation secret." });
}
