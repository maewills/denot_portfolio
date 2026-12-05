/**
 * How a page went, as far as the page itself can tell: said with an event
 * sent as it goes (season_prompt_closed with how `left_page`, from
 * SeasonPrompt.tsx), or by the page that loads next if it was reloaded
 * (page_reloaded, from reloads.ts), so a page that leaves on its own can be
 * told apart from one the visitor or the browser took away.
 *
 * It listens to the Navigation API's `navigate` event. A navigation started
 * within the page fires it: by script (`location.reload()`, the router), by
 * a link the visitor followed, or Back and Forward between the page's own
 * entries. One started by the browser itself does not: its reload button or
 * keys, a trackpad's pull to refresh, the address bar, the tab closed. A
 * navigation started by script carries the stack that asked for it. It also
 * notes a wheel turned upwards at the very top of the page just before the
 * page went: a pull down on a trackpad.
 *
 * And it keeps an eye on the visitor's own hands (`hands`): a reload asked
 * for from the keyboard, the pointer gone up to the browser's own buttons,
 * whether the page had the keyboard, how long since they last did anything.
 * A reload the browser made with none of those was not the visitor's.
 */

/**
 * Who took the page away:
 * - `script`: code in the page (`location.reload()`, the router);
 *   `left_from` says where, and whose if it is not the site's own. With no
 *   `left_from`, it was asked for from where the page cannot see: a browser
 *   extension's own (content) script, or a `<meta http-equiv="refresh">`.
 * - `link`: a link (or a form) the visitor followed.
 * - `history`: Back or Forward between entries of the page.
 * - `browser`: the browser itself: its reload button or keys, a trackpad's
 *   pull to refresh, Back or Forward to another page, the address bar, the
 *   tab closed. Or an extension reloading the tab from its background, or
 *   the developer tools.
 * - `unknown`: this browser cannot say (it has no Navigation API).
 */
export type LeftBy = "script" | "link" | "history" | "browser" | "unknown";

export type Leaving = {
  left_by: LeftBy;
  /** The navigation that took it, when the page heard one: reload, push, replace or traverse. */
  left_as?: string;
  /** For `script`: the first few calls that asked for it (function and file:line:column; from another origin, with its host). */
  left_from?: string;
  /** A wheel turned upwards at the very top of the page in the moment before: a trackpad pull down. */
  pulled_down: boolean;
};

/**
 * Where the pointer was as the page went: over the page (`in`), gone from it
 * through its top edge, towards the browser's own buttons (`top`), gone from
 * it another way (`out`), or never seen (`unseen`: a touch screen, a
 * keyboard, a page gone before the pointer moved).
 */
export type Pointer = "in" | "top" | "out" | "unseen";

/** What the visitor's own hands were doing as the page went: whether taking it could have been theirs. */
export type Hands = {
  /** A reload was asked for from the keyboard in the moments before: F5, or R with Command or Control. */
  reload_key: boolean;
  pointer: Pointer;
  /** The page had the keyboard: not the address bar, another window or the developer tools. */
  focused: boolean;
  /** Since the visitor last pressed, clicked, typed or turned the wheel on the page (ms); absent if they never did. */
  idle_ms?: number;
};

/** The page went this soon after a `navigate` event, or a reload key: that took it (ms). */
export const NAVIGATE_WITHIN_MS = 10_000;

/** The pointer left the page this near its top edge: it went up, to the browser's own buttons (px). */
export const TOP_EDGE_PX = 8;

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

/**
 * One call of a stack: Chrome's `at name (url:1:2)` or `at url:1:2`, or
 * Safari's and Firefox's `name@url:1:2`. The file is said without its path;
 * one from another origin than `host` (a tool's script, a browser
 * extension's) with whose it is: `www.example.com/tool.js:1:2`,
 * `chrome-extension://<its id>/content.js:1:2`.
 */
function frame(line: string, host: string): string {
  const v8 = /^at (?:(.*?) \()?(.*?)\)?$/.exec(line);
  const [, name, where] = v8 ?? /^(.*?)@(.*)$/.exec(line) ?? [line, "", line];
  const file = where.slice(where.lastIndexOf("/") + 1);
  const [, scheme, from] = /^([a-z][\w+.-]*):\/\/([^/]+)\//i.exec(where) ?? [];
  const whose = from && from !== host ? `${/^https?$/i.test(scheme) ? "" : `${scheme}://`}${from}/` : "";
  return name ? `${name} ${whose}${file}` : `${whose}${file}`;
}

/**
 * A stack, compacted for `left_from`: its first `FRAMES` calls after the
 * one it was taken in, each as `function file:line:column` (`frame`),
 * joined with " < " (called from). `host` is the site's own (the page's).
 */
export function compactStack(stack: string | undefined, host: string = window.location.host): string | undefined {
  if (!stack) return undefined;
  const lines = stack.split("\n").map((line) => line.trim());
  const v8 = lines.filter((line) => line.startsWith("at "));
  // Chrome's starts with the error's own line; Safari's and Firefox's are all calls.
  const calls = v8.length ? v8 : lines.filter((line) => line.includes("@"));
  const frames = calls.slice(1, 1 + FRAMES).map((call) => frame(call, host));
  return frames.length ? frames.join(" < ").slice(0, FROM_MAX) : undefined;
}

/** A reload asked for from the keyboard: F5, or R with Command (a Mac) or Control. */
const isReloadKey = (event: KeyboardEvent) => event.key === "F5" || ((event.metaKey || event.ctrlKey) && event.key?.toLowerCase() === "r");

type Heard = { as: string; by: LeftBy; from?: string; at: number };

export type LeavingWatch = {
  /** How the page is going, as far as it can tell, at the moment it goes. */
  read: (going: Going) => Leaving;
  /** What the visitor's own hands were doing, at the moment it goes. */
  hands: () => Hands;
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
  let reloadKeyAt = Number.NEGATIVE_INFINITY;
  let inputAt = Number.NEGATIVE_INFINITY;
  let pointer: Pointer = "unseen";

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
    inputAt = performance.now();
    if (event.deltaY < 0 && Math.abs(event.deltaY) >= Math.abs(event.deltaX) && window.scrollY <= 0) pulledAt = inputAt;
  };

  const onKey = (event: KeyboardEvent) => {
    inputAt = performance.now();
    if (isReloadKey(event)) reloadKeyAt = inputAt;
  };
  const onPress = () => {
    inputAt = performance.now();
    pointer = "in";
  };
  // Over the page from the start, the pointer says so the first time it moves.
  const onMove = () => {
    if (pointer === "unseen") pointer = "in";
  };
  const onEnter = () => {
    pointer = "in";
  };
  const onLeave = (event: MouseEvent) => {
    pointer = event.clientY <= TOP_EDGE_PX ? "top" : "out";
  };

  const root = document.documentElement;
  navigation?.addEventListener("navigate", onNavigate);
  window.addEventListener("wheel", onWheel, { passive: true, capture: true });
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("pointerdown", onPress, { passive: true, capture: true });
  window.addEventListener("mousemove", onMove, { passive: true, capture: true, once: true });
  // The whole page's edge: these two do not bubble, so they are the pointer coming over it and leaving it.
  root.addEventListener("mouseenter", onEnter);
  root.addEventListener("mouseleave", onLeave);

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
    hands: () => {
      const now = performance.now();
      const hands: Hands = { reload_key: now - reloadKeyAt <= NAVIGATE_WITHIN_MS, pointer, focused: document.hasFocus() };
      if (Number.isFinite(inputAt)) hands.idle_ms = Math.round(now - inputAt);
      return hands;
    },
    stop: () => {
      navigation?.removeEventListener("navigate", onNavigate);
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPress, { capture: true });
      window.removeEventListener("mousemove", onMove, { capture: true });
      root.removeEventListener("mouseenter", onEnter);
      root.removeEventListener("mouseleave", onLeave);
    },
  };
}
