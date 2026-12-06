/**
 * Next's own control-flow signals (a page bailing out of static rendering, a
 * redirect, a not-found) are thrown as errors and must reach Next. Swallowed
 * by a catch meant for an API's failures, a bail-out becomes whatever that
 * catch returns, baked into a static page: an empty blog over posts that are
 * sitting in Notion.
 *
 * Call it first in any catch on a render path, or let `orElse` make the
 * call. No imports, so tests load it.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/next-signal.ts).
 */
export function rethrowNextSignal(error: unknown): void {
  const digest = (error as { digest?: unknown } | null)?.digest;
  if (typeof digest === "string" && (digest === "DYNAMIC_SERVER_USAGE" || digest.startsWith("NEXT_"))) {
    throw error;
  }
}

/**
 * `work`'s answer, or `fallback` when it fails: a catch on a render path in
 * one call. Next's signals pass through; any other failure is logged under
 * `label` (what could not be done) and answered with the fallback.
 */
export async function orElse<T>(work: () => Promise<T>, fallback: T, label: string): Promise<T> {
  try {
    return await work();
  } catch (error) {
    rethrowNextSignal(error);
    console.warn(`${label}: ${error instanceof Error ? error.message : String(error)}`);
    return fallback;
  }
}
