/**
 * What the site remembers of the seasons (storage.ts): the seasons turned on,
 * kept; a preview, for the tab's visit. And where storage is blocked, a
 * change still holds for the page view (src/lib/safe-storage.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { forgetHeldForTests } from "@/lib/safe-storage";
import { INVITE_TIMES } from "./picker";
import { FOLLOW, VISIT_GAP_MS } from "./season";
import {
  ASKED_KEY,
  INVITED_KEY,
  OLD_MONTH_KEY,
  PREVIEW_AWAY_KEY,
  PREVIEW_KEY,
  SEASON_KEY,
  bookmarkDue,
  invitedTimes,
  inviteDue,
  isFollowing,
  markAsked,
  markInvited,
  markPickerFound,
  markPreviewAway,
  markPreviewBack,
  readFestive,
  readStoredSeason,
  wasAsked,
  writeFestive,
  writeStoredSeason,
} from "./storage";

/** The visitor's browser in a time zone. */
const inZone = (timeZone: string) =>
  vi.spyOn(Intl, "DateTimeFormat").mockReturnValue({ resolvedOptions: () => ({ timeZone }) } as Intl.DateTimeFormat);

beforeEach(() => {
  inZone("Europe/London");
});

afterEach(() => {
  forgetHeldForTests();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

const DECEMBER = new Date(2026, 11, 10, 12);
const minutes = (n: number) => n * 60 * 1000;
const later = (from: Date, ms: number) => new Date(from.getTime() + ms);
const kept = () => window.localStorage.getItem(SEASON_KEY);
const previewed = () => window.sessionStorage.getItem(PREVIEW_KEY);

describe("a visitor who never changed season", () => {
  it("sees autumn: nothing to show", () => {
    expect(readStoredSeason(DECEMBER)).toBeNull();
    expect(readStoredSeason(new Date(2027, 6, 1))).toBeNull();
    expect(isFollowing()).toBe(false);
  });

  it("sees autumn whatever junk is stored", () => {
    window.localStorage.setItem(SEASON_KEY, "monsoon");
    window.sessionStorage.setItem(PREVIEW_KEY, "monsoon");
    expect(readStoredSeason(DECEMBER)).toBeNull();
  });
});

describe("a change of season", () => {
  it("turns the seasons on for good, and previews the season picked for this tab", () => {
    writeStoredSeason("summer", DECEMBER);
    expect(kept()).toBe(FOLLOW);
    expect(isFollowing()).toBe(true);
    expect(previewed()).toBe("summer");
    // the tab is on screen: no time away
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBeNull();
    expect(readStoredSeason(DECEMBER)).toBe("summer");
  });

  it("to the season outside previews nothing, and ends a preview", () => {
    writeStoredSeason("summer", DECEMBER);
    writeStoredSeason("winter", DECEMBER);
    expect(kept()).toBe(FOLLOW);
    expect(previewed()).toBeNull();
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBeNull();
    expect(readStoredSeason(DECEMBER)).toBe("winter");
  });

  it("to autumn in December is a preview like any other", () => {
    writeStoredSeason("autumn", DECEMBER);
    expect(kept()).toBe(FOLLOW);
    expect(previewed()).toBe("autumn");
    expect(readStoredSeason(DECEMBER)).toBe("autumn");
  });

  it("knows the season outside by the visitor's hemisphere", () => {
    inZone("Australia/Sydney");
    writeStoredSeason("summer", DECEMBER);
    expect(previewed()).toBeNull();
    writeStoredSeason("winter", DECEMBER);
    expect(previewed()).toBe("winter");
  });

  it("takes away the month a choice was once stored with", () => {
    window.localStorage.setItem(SEASON_KEY, "winter");
    window.localStorage.setItem(OLD_MONTH_KEY, "2026-12");
    writeStoredSeason("spring", DECEMBER);
    expect(kept()).toBe(FOLLOW);
    expect(window.localStorage.getItem(OLD_MONTH_KEY)).toBeNull();
  });
});

describe("following the seasons", () => {
  it("is the season outside, turning with the calendar", () => {
    window.localStorage.setItem(SEASON_KEY, FOLLOW);
    expect(readStoredSeason(DECEMBER)).toBe("winter");
    expect(readStoredSeason(new Date(2027, 2, 1))).toBe("spring");
    expect(readStoredSeason(new Date(2027, 5, 1))).toBe("summer");
    expect(readStoredSeason(new Date(2027, 8, 1))).toBe("autumn");
  });

  it("is the visitor's own season in the south", () => {
    inZone("Australia/Sydney");
    window.localStorage.setItem(SEASON_KEY, FOLLOW);
    expect(readStoredSeason(DECEMBER)).toBe("summer");
    expect(readStoredSeason(new Date(2027, 2, 1))).toBe("autumn");
  });

  it("is what a choice stored before previews now means, whatever it was", () => {
    window.localStorage.setItem(SEASON_KEY, "summer");
    window.localStorage.setItem(OLD_MONTH_KEY, "2026-12");
    expect(isFollowing()).toBe(true);
    expect(readStoredSeason(DECEMBER)).toBe("winter");
    // read only: it stays as it was until the visitor next changes season
    expect(kept()).toBe("summer");
  });
});

describe("a preview's visit", () => {
  it("goes on while the tab is on screen, however long", () => {
    writeStoredSeason("summer", DECEMBER);
    expect(readStoredSeason(later(DECEMBER, minutes(240)))).toBe("summer");
  });

  it("goes on through a reload or a short time away", () => {
    writeStoredSeason("summer", DECEMBER);
    const hidden = later(DECEMBER, minutes(240));
    markPreviewAway(hidden);
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBe(String(hidden.getTime()));
    expect(readStoredSeason(later(hidden, VISIT_GAP_MS))).toBe("summer");
    expect(markPreviewBack(later(hidden, minutes(10)))).toBe(false);
    // on screen again: the time away is gone
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBeNull();
    expect(readStoredSeason(later(hidden, minutes(120)))).toBe("summer");
  });

  it("is over once the tab has been away more than 30 minutes: the season outside", () => {
    writeStoredSeason("summer", DECEMBER);
    markPreviewAway(DECEMBER);
    expect(readStoredSeason(later(DECEMBER, VISIT_GAP_MS + 1))).toBe("winter");
    expect(markPreviewBack(later(DECEMBER, minutes(31)))).toBe(true);
    expect(previewed()).toBeNull();
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBeNull();
    expect(readStoredSeason(later(DECEMBER, minutes(31)))).toBe("winter");
  });

  it("counts from when the tab was first put away: closing it later starts nothing again", () => {
    writeStoredSeason("summer", DECEMBER);
    markPreviewAway(DECEMBER);
    // hidden, then closed an hour later: brought back by "reopen closed tab"
    markPreviewAway(later(DECEMBER, minutes(60)));
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBe(String(DECEMBER.getTime()));
    expect(readStoredSeason(later(DECEMBER, minutes(61)))).toBe("winter");
  });

  it("put away with no preview, or back to one, stores nothing", () => {
    markPreviewAway(DECEMBER);
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBeNull();
    expect(markPreviewBack(DECEMBER)).toBe(false);
  });

  it("starts afresh with the next change of season", () => {
    writeStoredSeason("summer", DECEMBER);
    markPreviewAway(DECEMBER);
    writeStoredSeason("spring", later(DECEMBER, minutes(10)));
    expect(window.sessionStorage.getItem(PREVIEW_AWAY_KEY)).toBeNull();
    expect(readStoredSeason(later(DECEMBER, minutes(90)))).toBe("spring");
  });
});

describe("the bookmark", () => {
  it("is due for a visitor still in autumn, in a season outside that is not autumn", () => {
    expect(bookmarkDue(DECEMBER)).toBe(true);
    expect(bookmarkDue(new Date(2027, 3, 1))).toBe(true);
    expect(bookmarkDue(new Date(2027, 6, 1))).toBe(true);
  });

  it("is not due in autumn: it waits, unasked, for another season", () => {
    expect(bookmarkDue(new Date(2026, 9, 20))).toBe(false);
    expect(wasAsked()).toBe(false);
    expect(window.localStorage.getItem(ASKED_KEY)).toBeNull();
    expect(bookmarkDue(DECEMBER)).toBe(true);
  });

  it("is not due in the south's autumn, and is in its summer", () => {
    inZone("Australia/Sydney");
    expect(bookmarkDue(new Date(2027, 3, 1))).toBe(false);
    expect(bookmarkDue(DECEMBER)).toBe(true);
  });

  it("is never due once answered or put away", () => {
    markAsked();
    expect(bookmarkDue(DECEMBER)).toBe(false);
  });

  it("is due again after a glimpse", () => {
    window.localStorage.setItem(ASKED_KEY, "glimpsed");
    expect(bookmarkDue(DECEMBER)).toBe(true);
  });

  it("is never due once the seasons are on, by the picker or a choice stored before previews", () => {
    writeStoredSeason("summer", new Date(2026, 9, 20));
    expect(bookmarkDue(DECEMBER)).toBe(false);
    window.localStorage.setItem(SEASON_KEY, "spring");
    expect(bookmarkDue(DECEMBER)).toBe(false);
  });
});

describe("the picker's invite", () => {
  const OCTOBER = new Date(2026, 9, 20);

  it("is due for a visitor who has never changed season, on a page the bookmark cannot drop on, in any season", () => {
    expect(inviteDue(false, OCTOBER)).toBe(true);
    expect(inviteDue(false, DECEMBER)).toBe(true);
  });

  it("is due on the home page in autumn, when the bookmark has nothing to ask", () => {
    expect(inviteDue(true, OCTOBER)).toBe(true);
  });

  it("gives way, on the home page, to the bookmark while it is due, and plays there once it has been answered", () => {
    expect(inviteDue(true, DECEMBER)).toBe(false);
    markAsked();
    expect(inviteDue(true, DECEMBER)).toBe(true);
  });

  it(`plays on ${INVITE_TIMES} page loads at most, counted as it plays`, () => {
    expect(invitedTimes()).toBe(0);
    for (let n = 1; n <= INVITE_TIMES; n++) {
      expect(inviteDue(false, OCTOBER)).toBe(true);
      markInvited();
      expect(invitedTimes()).toBe(n);
    }
    expect(window.localStorage.getItem(INVITED_KEY)).toBe(String(INVITE_TIMES));
    expect(inviteDue(false, OCTOBER)).toBe(false);
  });

  it("never plays again once the visitor has found the picker for themselves", () => {
    markInvited();
    markPickerFound();
    expect(invitedTimes()).toBe(INVITE_TIMES);
    expect(inviteDue(false, OCTOBER)).toBe(false);
  });

  it("is never due once the seasons are on", () => {
    writeStoredSeason("winter", OCTOBER);
    expect(inviteDue(false, OCTOBER)).toBe(false);
    expect(invitedTimes()).toBe(0);
  });

  it("reads nonsense where its count should be as none", () => {
    for (const stored of ["", "-2", "many", "0"]) {
      window.localStorage.setItem(INVITED_KEY, stored);
      expect(invitedTimes(), stored).toBe(0);
    }
  });
});

const blockStorage = () => {
  for (const method of ["getItem", "setItem", "removeItem", "key"] as const) {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  }
};

describe("seasons with storage blocked", () => {
  it("start as a first visit's", () => {
    blockStorage();
    expect(readStoredSeason(DECEMBER)).toBeNull();
    expect(readFestive()).toBe(false);
    expect(wasAsked()).toBe(false);
  });

  it("hold for the page view once changed", () => {
    blockStorage();
    writeStoredSeason("summer", DECEMBER);
    writeFestive(true);
    markAsked();
    expect(isFollowing()).toBe(true);
    expect(readStoredSeason(DECEMBER)).toBe("summer");
    expect(readFestive()).toBe(true);
    expect(wasAsked()).toBe(true);
    writeFestive(false);
    expect(readFestive()).toBe(false);
  });

  it("play the invite once a page view, never more, with nothing kept", () => {
    blockStorage();
    expect(inviteDue(false, DECEMBER)).toBe(true);
    markInvited();
    expect(invitedTimes()).toBe(1);
    markPickerFound();
    expect(inviteDue(false, DECEMBER)).toBe(false);
    forgetHeldForTests();
    expect(invitedTimes()).toBe(0);
  });

  it("are gone on the next page view", () => {
    blockStorage();
    writeStoredSeason("summer", DECEMBER);
    forgetHeldForTests();
    expect(readStoredSeason(DECEMBER)).toBeNull();
  });
});
