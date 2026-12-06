/**
 * The pre-paint script: the first thing in <head> (src/app/layout.tsx).
 *
 * The server always renders autumn. A returning visitor who chose another
 * season is switched here, before the first paint, so nothing flashes. It is
 * hand-written ES5 in one try/catch and must agree with seasonOrDefault()
 * in season.ts and readFestive() in storage.ts (as restoreStoredSeason() in
 * store.ts does, once React is up); season.test.ts ("the pre-paint boot
 * script") runs this exact string to hold that.
 */

import { THEME_COLOR } from "./season";
import { FESTIVE_KEY, SEASON_KEY } from "./storage";
import { madeHere, type Markup } from "@/lib/html/markup";

// the script's own text, with the code's keys and colours
export const SEASON_BOOT_SCRIPT: Markup = madeHere(
  "(function(){var d=document.documentElement,s='autumn',f='off';" +
  "try{var v=window.localStorage.getItem('" + SEASON_KEY + "');" +
  "if(v==='autumn'||v==='winter'||v==='spring'||v==='summer')s=v;" +
  "if(window.localStorage.getItem('" + FESTIVE_KEY + "')==='on')f='on';}catch(e){}" +
  "d.setAttribute('data-season',s);d.setAttribute('data-deco',f);" +
  "try{var c=" + JSON.stringify(THEME_COLOR) + ",m=document.createElement('meta');" +
  "m.setAttribute('name','theme-color');m.setAttribute('content',c[s]);" +
  "document.head.appendChild(m);}catch(e){}})();",
);
