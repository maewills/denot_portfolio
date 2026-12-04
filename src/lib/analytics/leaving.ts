/**
 * How a page went, as far as the page itself can tell: said with an event
 * sent as it goes (season_prompt_closed with how `left_page`, from
 * SeasonPrompt.tsx), so a page that leaves on its own can be told apart from
 * one the visitor or the browser took away.
 *
 * It listens to the Navigation API's `navigate` event. A navigation started
 * within the page fires it: by script (`location.reload()`, the router), by
 * a link the visitor followed, or Back and Forward between the page's own
 * entries. One started by the browser itself does not: its reload button or
 * keys, a trackpad's pull to refresh, the address bar, the tab closed. A
 * navigation started by script carries the stack that asked for it. It also
 * notes a wheel turned upwards at the very top of the page just before the
 * page went: a pull down on a trackpad.
 */

/**
 * Who took the page away:
 * - `script`: the page's own code (`location.reload()`, the router);
 *   `left_from` says where.
 * - `link`: a link (or a form) the visitor followed.
 * - `history`: Back or Forward between entries of the page.
 * - `browser`: the browser itself: its reload button or keys, a trackpad's
 *   pull to refresh, Back or Forward to another page, the address bar, the
 *   tab closed. (Or an extension that reloads tabs.)
 * - `unknown`: this browser cannot say (it has no Navigation API).
 */
export type LeftBy = "script" | "link" | "history" | "browser" | "unknown";

export type Leaving = {
  left_by: LeftBy;
  /** The navigation that took it, when the page heard one: reload, push, replace or traverse. */
  left_as?: string;
  /** For `script`: the first few calls that asked for it (function and file:line:column). */
  left_from?: string;
  /** A wheel turned upwards at the very top of the page in the moment before: a trackpad pull down. */
  pulled_down: boolean;
};

/** The page went this soon after a `navigate` event: that navigation took it (ms). */
export const NAVIGATE_WITHIN_MS = 10_000;

/** The page went this soon after a wheel turned upwards at the top: pulled down (ms). */
export const PULL_WITHIN_MS = 1_500;

/** How the page is going: altogether (`pagehide`), or to another page of the site in the same visit. */
export type Going = "page" | "route";

/** The parts of the Navigation API's NavigateEvent read here. */
type NavigateEventLike = Event & {
  navigationType: string;
  userInitiated: boolean;
  destination: { sameDocument: boolean };
  downloadRequest?: string | null;
};

function navigationApi(): EventTarget | null {
  const navigation = (window as { navigation?: { addEventListener?: unknown } }).navigation;
  return navigation && typeof navigation.addEventListener === "function" ? (navigation as EventTarget) : null;
}

/** How many calls `left_from` keeps, and how long it may run. */
const FRAMES = 4;
const FROM_MAX = 300;

/** One call of a stack: Chrome's `at name (url:1:2)` or `at url:1:2`, or Safari's and Firefox's `name@url:1:2`. */
function frame(line: string): string {
  const v8 = /^at (?:(.*?) \()?(.*?)\)?$/.exec(line);
  const [, name, where] = v8 ?? /^(.*?)@(.*)$/.exec(line) ?? [line, "", line];
  const file = where.slice(where.lastIndexOf("/") + 1);
  return name ? `${name} ${file}` : file;
}

/**
 * A stack, compacted for `left_from`: its first `FRAMES` calls after the
 * one it was taken in, each as `function file:line:column` (the file without
 * its path), joined with " < " (called from).
 */
export function compactStack(stack: string | undefined): string | undefined {
  if (!stack) return undefined;
  const lines = stack.split("\n").map((line) => line.trim());
  const v8 = lines.filter((line) => line.startsWith("at "));
  // Chrome's starts with the error's own line; Safari's and Firefox's are all calls.
  const calls = v8.length ? v8 : lines.filter((line) => line.includes("@"));
  const frames = calls.slice(1, 1 + FRAMES).map(frame);
  return frames.length ? frames.join(" < ").slice(0, FROM_MAX) : undefined;
}

type Heard = { as: string; by: LeftBy; from?: string; at: number };

export type LeavingWatch = {
  /** How the page is going, as far as it can tell, at the moment it goes. */
  read: (going: Going) => Leaving;
  /** Stops listening; `read` still says what was heard. */
  stop: () => void;
};

/** Starts listening for how the page might go. */
export function watchLeaving(): LeavingWatch {
  const navigation = navigationApi();
  /** The last navigation heard that takes the page away altogether (a reload, or to another document). */
  let away: Heard | null = null;
  /** The last one heard within the page (the router going to another page of the site). */
  let within: Heard | null = null;
  let pulledAt = Number.NEGATIVE_INFINITY;

  const onNavigate = (event: Event) => {
    const { navigationType, userInitiated, destination, downloadRequest } = event as NavigateEventLike;
    if (downloadRequest != null) return; // a download: the page stays
    const sameDocument = destination.sameDocument && navigationType !== "reload";
    // The router keeping its place in the page's own entry.
    if (sameDocument && navigationType === "replace") return;
    const by: LeftBy = navigationType === "traverse" ? "history" : userInitiated ? "link" : "script";
    // The stack is taken here, so its first call is this listener.
    const heard: Heard = { as: navigationType, by, at: performance.now() };
    if (by === "script") heard.from = compactStack(new Error().stack);
    if (sameDocument) within = heard;
    else away = heard;
  };

  const onWheel = (event: WheelEvent) => {
    if (event.deltaY < 0 && Math.abs(event.deltaY) >= Math.abs(event.deltaX) && window.scrollY <= 0) pulledAt = performance.now();
  };

  navigation?.addEventListener("navigate", onNavigate);
  window.addEventListener("wheel", onWheel, { passive: true, capture: true });

  return {
    read: (going) => {
      const now = performance.now();
      const pulled_down = now - pulledAt <= PULL_WITHIN_MS;
      const heard = going === "page" ? away : within;
      if (heard && now - heard.at <= NAVIGATE_WITHIN_MS) {
        const leaving: Leaving = { left_by: heard.by, left_as: heard.as, pulled_down };
        if (heard.from) leaving.left_from = heard.from;
        return leaving;
      }
      // Nothing heard: the browser itself, if this one would have said.
      return { left_by: navigation && going === "page" ? "browser" : "unknown", pulled_down };
    },
    stop: () => {
      navigation?.removeEventListener("navigate", onNavigate);
      window.removeEventListener("wheel", onWheel, { capture: true });
    },
  };
}
