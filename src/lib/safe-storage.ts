/**
 * The browser's storage, kept (`local`) or for this tab (`session`), read and
 * written so that storage blocked (private browsing, cookies switched off)
 * never breaks a page: a read finds nothing, a write or a removal is let go,
 * and the page carries on as a first visit would. Every use of storage on
 * the site goes through here, so a new one cannot forget to, but for the
 * season's boot script (src/lib/season/boot.ts), which runs as a string
 * before any module and guards its own.
 *
 * In a module of its own, importing nothing, so every layer can read it.
 */

type Area = "localStorage" | "sessionStorage";

export type SafeStorage = {
  /** The value kept under `key`, or null: none kept, or storage blocked. */
  get(key: string): string | null;
  /** Keeps `value` under `key`. Blocked, it holds for this page view only. */
  set(key: string, value: string): void;
  remove(key: string): void;
  /** Every key kept there, or none where storage is blocked. */
  keys(): string[];
};

function guarded(area: Area): SafeStorage {
  return {
    get(key) {
      try {
        return window[area].getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window[area].setItem(key, value);
      } catch {
        // blocked, or full: let go
      }
    },
    remove(key) {
      try {
        window[area].removeItem(key);
      } catch {
        // blocked: nothing was kept there
      }
    },
    keys() {
      try {
        const storage = window[area];
        return Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => key !== null);
      } catch {
        return [];
      }
    },
  };
}

export const local = guarded("localStorage");
export const session = guarded("sessionStorage");
