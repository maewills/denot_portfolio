/**
 * The pre-paint script: the first thing in <head> (src/app/layout.tsx).
 *
 * The server always renders autumn. A returning visitor who chose a season
 * is switched here, before the first paint, so nothing flashes: to their
 * choice for the rest of the season they made it in, and after that to the
 * season outside their window (seasonToShow in season.ts). It is hand-written
 * ES5 in one try/catch, built from season.ts's own tables and storage.ts's
 * keys, and must agree with seasonToShow() and readFestive() (as
 * restoreStoredSeason() in store.ts does, once React is up); season.test.ts
 * ("the pre-paint boot script") runs this exact string against them, for
 * every month, hemisphere and stored value, to hold that.
 *
 * It reads the clock and the time zone from `window` (window.Date,
 * window.Intl), which are the page's own, so a test can hand it others.
 */

import { MONTH_PATTERN, NORTH, OPPOSITE, SEASONS_BEGAN, SOUTHERN_ZONES, THEME_COLOR } from "./season";
import { CHOSEN_IN_KEY, FESTIVE_KEY, SEASON_KEY } from "./storage";
import { madeHere, type Markup } from "@/lib/html/markup";

const json = JSON.stringify;

// the script's own text, with the code's keys, tables and colours
export const SEASON_BOOT_SCRIPT: Markup = madeHere(
  "(function(){var w=window,d=document.documentElement,s='autumn',f='off';" +
  "try{var l=w.localStorage,v=l.getItem(" + json(SEASON_KEY) + ");" +
  "if(v==='autumn'||v==='winter'||v==='spring'||v==='summer'){" +
  // the season of all time a month is in (seasonNumber)
  "var n=new w.Date(),m=l.getItem(" + json(CHOSEN_IN_KEY) + ")," +
  "t=function(y,i){return Math.floor((y*12+i+1)/3);};" +
  "if(m===null)m=" + json(SEASONS_BEGAN) + ";" +
  // chosen this season: the choice holds
  "if(/" + MONTH_PATTERN.source + "/.test(m)&&t(+m.slice(0,4),m.slice(5)-1)===t(n.getFullYear(),n.getMonth()))s=v;" +
  // chosen in an earlier one: the season outside, north unless the zone is southern
  "else{s=" + json(NORTH) + "[n.getMonth()];" +
  "try{var z=w.Intl.DateTimeFormat().resolvedOptions().timeZone||'',S=" + json(SOUTHERN_ZONES) + ",i,p;" +
  "for(i=0;i<S.length;i++){p=S[i];if(p.charAt(p.length-1)==='/'?z.indexOf(p)===0:z===p){s=" + json(OPPOSITE) + "[s];break;}}" +
  "}catch(e){}}}" +
  "if(l.getItem(" + json(FESTIVE_KEY) + ")==='on')f='on';}catch(e){}" +
  "d.setAttribute('data-season',s);d.setAttribute('data-deco',f);" +
  "try{var c=" + json(THEME_COLOR) + ",x=document.createElement('meta');" +
  "x.setAttribute('name','theme-color');x.setAttribute('content',c[s]);" +
  "document.head.appendChild(x);}catch(e){}})();",
);
