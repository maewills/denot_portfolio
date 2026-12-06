import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/http/rate-limit";
import { refreshSite } from "@/lib/content/revalidate";
import { revalidationSecret, secretMatches } from "@/lib/http/secrets";
import { logFor } from "@/lib/log/log";

const log = logFor("revalidate");

/**
 * Refresh Field Notes now rather than within the minute. Called by a Notion
 * database automation ("Send webhook", with the secret as an
 * `x-revalidation-secret` header), or by hand:
 *
 *     curl -X POST https://denot.app/api/revalidate -H "x-revalidation-secret: …"
 *
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, app/api/revalidate).
 * The check fails closed: with REVALIDATION_SECRET unset the route refuses
 * everything, and a request without the secret is refused. The header is the
 * one way in: a secret in a body is kept in an automation's payload history.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, { key: "revalidate", max: 20, windowMs: 60_000 });
  if (limited) return limited;

  const expected = revalidationSecret();
  if (!expected) {
    log.error("REVALIDATION_SECRET is not set; refusing");
    return NextResponse.json({ message: "Revalidation is not configured" }, { status: 503 });
  }

  const given = request.headers.get("x-revalidation-secret") ?? "";
  if (!given || !secretMatches(given, expected)) {
    // said as the unset secret is, so a misconfigured automation shows in the
    // log; never the value it sent
    log.warn(`refused a call: its x-revalidation-secret header was ${given ? "not the secret" : "missing"}`);
    return NextResponse.json({ message: "Invalid secret" }, { status: 401 });
  }

  refreshSite({ allBodies: true });
  return NextResponse.json({ revalidated: true });
}

export async function GET() {
  return NextResponse.json({ message: "Revalidation endpoint. POST with the revalidation secret." });
}
