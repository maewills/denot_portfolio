/**
 * What the site tells whoever runs it, in the server's log (or, for a page
 * in the browser, its console): each line says where it comes from
 * (`[media] ...`), so the log reads and searches by part. Every log line the
 * site writes goes through here, never a bare console call.
 */
type Level = "info" | "warn" | "error";

export type Log = Readonly<Record<Level, (message: string, ...detail: unknown[]) => void>>;

/** The log for one part of the site, its lines starting `[scope]`. */
export function logFor(scope: string): Log {
  const say = (level: Level) => (message: string, ...detail: unknown[]) => console[level](`[${scope}] ${message}`, ...detail);
  return { info: say("info"), warn: say("warn"), error: say("error") };
}

/** What a thrown thing says: an Error's message, or anything else as text. */
export const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));
