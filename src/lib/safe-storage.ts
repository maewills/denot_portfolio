/**
 * The browser's storage, kept (`local`) or for this tab (`session`), read and
 * written so that storage blocked (private browsing, cookies switched off)
 * never breaks a page: a write the browser refuses is held in memory for
 * this page view instead, so the page still reads back what it chose (a
 * visitor's cookie choice applies, a season picked stays picked), and a
 * read with nothing held finds nothing, as a first visit would. Every use of
 * storage on the site goes through here, so a new one cannot forget to, but
 * for the season's boot script (src/lib/season/boot.ts), which runs as a
 * string before any module and guards its own.
 *
 * In a module of its own, importing nothing, so every layer can read it.
 */

type Area = "localStorage" | "sessionStorage";

export type SafeStorage = {
  /** The value kept (or held) under `key`, or null: none kept, or storage blocked and nothing held. */
  get(key: string): string | null;
  /** Keeps `value` under `key`. Blocked (or full), it is held in memory for this page view only. */
  set(key: string, value: string): void;
  /** Removes `key`, kept or held. */
  remove(key: string): void;
  /** Every key kept there or held, or only those held where storage is blocked. */
  keys(): string[];
};

/** Each area's writes the browser refused, for this page view. */
const held: Record<Area, Map<string, string>> = { localStorage: new Map(), sessionStorage: new Map() };

function guarded(area: Area): SafeStorage {
  const memory = held[area];
  return {
    get(key) {
      // A held value is newer than anything kept: the write that failed came after it.
      const value = memory.get(key);
      if (value !== undefined) return value;
      try {
        return window[area].getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window[area].setItem(key, value);
        memory.delete(key);
      } catch {
        // blocked, or full: held for this page view
        memory.set(key, value);
      }
    },
    remove(key) {
      memory.delete(key);
      try {
        window[area].removeItem(key);
      } catch {
        // blocked: nothing was kept there
      }
    },
    keys() {
      let kept: string[] = [];
      try {
        const storage = window[area];
        kept = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => key !== null);
      } catch {
        // blocked: only what is held
      }
      return [...new Set([...kept, ...memory.keys()])];
    },
  };
}

export const local = guarded("localStorage");
export const session = guarded("sessionStorage");

/** Tests only: forgets every value held in memory, as a new page view would. */
export function forgetHeldForTests(): void {
  held.localStorage.clear();
  held.sessionStorage.clear();
}
