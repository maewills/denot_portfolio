/**
 * The pre-paint script: the first thing in <head> (src/app/layout.tsx).
 *
 * The server always renders autumn. A visitor who has turned the seasons on,
 * or is previewing one, is switched here, before the first paint, so nothing
 * flashes: to the season they are previewing in this tab, until its visit is
 * over, and otherwise to the season outside their window (seasonToShow in
 * season.ts). It is hand-written ES5 in try/catches, built from season.ts's
 * own tables and storage.ts's keys, and must agree with seasonToShow() and
 * readFestive() (as restoreStoredSeason() in store.ts does, once React is up);
 * season.test.ts ("the pre-paint boot script") runs this exact string against
 * them, for every month, hemisphere and stored value, to hold that.
 *
 * It reads the clock and the time zone from `window` (window.Date,
 * window.Intl), which are the page's own, so a test can hand it others.
 */

import { FOLLOW, NORTH, OPPOSITE, SEASONS, SOUTHERN_ZONES, THEME_COLOR, VISIT_GAP_MS } from "./season";
import { FESTIVE_KEY, PREVIEW_AWAY_KEY, PREVIEW_KEY, SEASON_KEY } from "./storage";
import { madeHere, type Markup } from "@/lib/html/markup";

const json = JSON.stringify;

/** The seasons' names as an object's keys, each 1: `k[name]===1` is isSeason(name). */
const NAMES = json(Object.fromEntries(SEASONS.map((season) => [season, 1])));

// the script's own text, with the code's keys, tables and colours
export const SEASON_BOOT_SCRIPT: Markup = madeHere(
  "(function(){var w=window,d=document.documentElement,s='autumn',f='off',n=new w.Date(),k=" + NAMES + ";" +
  // seasons turned on (follows): the season outside, north unless the zone is southern
  "try{var l=w.localStorage,v=l.getItem(" + json(SEASON_KEY) + ");" +
  "if(v===" + json(FOLLOW) + "||k[v]===1){s=" + json(NORTH) + "[n.getMonth()];" +
  "try{var z=w.Intl.DateTimeFormat().resolvedOptions().timeZone||'',S=" + json(SOUTHERN_ZONES) + ",i,p;" +
  "for(i=0;i<S.length;i++){p=S[i];if(p.charAt(p.length-1)==='/'?z.indexOf(p)===0:z===p){s=" + json(OPPOSITE) + "[s];break;}}" +
  "}catch(e){}}" +
  "if(l.getItem(" + json(FESTIVE_KEY) + ")==='on')f='on';}catch(e){}" +
  // a season previewed in this tab, until its visit is over (previewLapsed):
  // its tab on screen (nothing stored), or put away no more than VISIT_GAP_MS ago
  "try{var t=w.sessionStorage,r=t.getItem(" + json(PREVIEW_KEY) + "),q=t.getItem(" + json(PREVIEW_AWAY_KEY) + ");" +
  "if(k[r]===1&&(q===null||/^[0-9]+$/.test(q)&&n.getTime()-q<=" + VISIT_GAP_MS + "))s=r;}catch(e){}" +
  "d.setAttribute('data-season',s);d.setAttribute('data-deco',f);" +
  "try{var c=" + json(THEME_COLOR) + ",x=document.createElement('meta');" +
  "x.setAttribute('name','theme-color');x.setAttribute('content',c[s]);" +
  "document.head.appendChild(x);}catch(e){}})();",
);
