/**
 * The cookie banner's pre-paint script: in <head>, after the season's
 * (src/app/layout.tsx).
 *
 * Every page's HTML holds the banner, hidden (CookieConsent.tsx). A visitor
 * who has not chosen yet is marked here, before the first paint, by
 * `data-consent="unset"` on <html>, and CSS shows them the banner from that
 * paint, sliding it in as the page first paints (globals.css, "The cookie
 * pop-up"). So it never waits for the page's script to load and run: on a
 * slow phone that put it, the largest thing on a first visit's screen, six
 * seconds in (docs/performance.md, "The cookie banner").
 *
 * On a slow phone the banner can so be there before the page's script, so
 * this also answers its two buttons until that script has it: the choice is
 * kept as writeConsent() keeps it, <html> is marked with it (CSS slides the
 * banner out; readConsent() reads it where storage is blocked), and
 * CONSENT_CLOSED_EVENT is sent, as the banner sends it. Once the page's
 * script has the banner (`data-open`), it answers them itself.
 *
 * It must agree with readConsent() (consent.ts): "unset" exactly when that
 * reads "unset", storage blocked included. boot.test.ts runs this exact
 * string against it for every stored value, and CookieConsent.test.tsx
 * against the banner as the server draws it. Hand-written ES5 in try/catch.
 */

import { madeHere, type Markup } from "@/lib/html/markup";
import {
  ANALYTICS_CONSENT_KEY,
  CHOICE,
  CONSENT_CLOSED_EVENT,
  CONSENT_MARK,
  COOKIE_CONSENT_KEY,
} from "./consent";

export { CONSENT_MARK } from "./consent";

/** The attribute that names each of the banner's two buttons' choice: CHOICE's value. */
export const CHOICE_ATTRIBUTE = "data-consent-choice";

const q = (value: string) => JSON.stringify(value);

export const CONSENT_BOOT_SCRIPT: Markup = madeHere(
  [
    "(function(){var h=document.documentElement,v=null;",
    `try{v=window.localStorage.getItem(${q(ANALYTICS_CONSENT_KEY)});}catch(e){}`,
    "if(v==='true'||v==='false')return;",
    `h.setAttribute(${q(CONSENT_MARK.attribute)},${q(CONSENT_MARK.undecided)});`,
    // a tap on one of the first visit's banner's buttons, while the page's script has not got it
    "document.addEventListener('click',function(e){",
    `var t=e.target,b=t&&t.closest?t.closest(${q(`[${CHOICE_ATTRIBUTE}]`)}):null,`,
    `p=b&&b.closest('[data-first]'),c=b&&b.getAttribute(${q(CHOICE_ATTRIBUTE)});`,
    `if(!p||p.hasAttribute('data-open')||h.getAttribute(${q(CONSENT_MARK.attribute)})!==${q(CONSENT_MARK.undecided)})return;`,
    `if(c!==${q(CHOICE.granted)}&&c!==${q(CHOICE.denied)})return;`,
    "try{var s=window.localStorage;",
    `s.setItem(${q(COOKIE_CONSENT_KEY)},c);s.setItem(${q(ANALYTICS_CONSENT_KEY)},c===${q(CHOICE.granted)}?'true':'false');}catch(e){}`,
    `h.setAttribute(${q(CONSENT_MARK.attribute)},c);`,
    `try{window.dispatchEvent(new Event(${q(CONSENT_CLOSED_EVENT)}));}catch(e){}`,
    "},true);})();",
  ].join(""),
);
