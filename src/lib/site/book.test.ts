// @vitest-environment node
/**
 * The order of the work, set by the Order on each Work row in Notion
 * (src/lib/site/book.ts): which case studies the book holds, in what order,
 * and the order everything is read in.
 */
import { describe, expect, it } from "vitest";

import { projects } from "@/lib/site/projects";
import type { Project } from "@/lib/site/project-types";
import { bookOrder, projectsById, studyOrder, type WorkOrder } from "./book";

const ids = (list: Project[]) => list.map((project) => project.id);
const CODE = ids(projects);

describe("the book", () => {
  it("holds the numbered case studies, by number, and leaves the rest out", () => {
    const order = { repothem: 2, starboard: 1, "sea-buddies": 3, deadgoodclub: 5, "how-to-puzzle-out-ai-writing": 4 };
    expect(ids(bookOrder(order))).toEqual(["starboard", "repothem", "sea-buddies", "how-to-puzzle-out-ai-writing", "deadgoodclub"]);
    expect(ids(bookOrder(order))).not.toContain("mobilefreemondays");
  });

  it("follows the order set in Notion today", () => {
    const today = { starboard: 1, repothem: 2, "sea-buddies": 3, "how-to-puzzle-out-ai-writing": 4, mobilefreemondays: 5, deadgoodclub: 6 };
    expect(ids(bookOrder(today))).toEqual(["starboard", "repothem", "sea-buddies", "how-to-puzzle-out-ai-writing", "mobilefreemondays", "deadgoodclub"]);
  });

  it("reads numbers as numbers: gaps, decimals and negatives all sort", () => {
    expect(ids(bookOrder({ deadgoodclub: 10, starboard: 2.5, repothem: -1, "sea-buddies": 2 }))).toEqual(["repothem", "sea-buddies", "starboard", "deadgoodclub"]);
  });

  it("keeps the data file's order between equal numbers", () => {
    expect(ids(bookOrder({ repothem: 4, mobilefreemondays: 4, starboard: 4 }))).toEqual(["starboard", "mobilefreemondays", "repothem"]);
  });

  it("is every case study, as the data file has them, when nothing is numbered", () => {
    expect(ids(bookOrder({}))).toEqual(CODE);
    // a number on something that is not a case study is not a number for the book
    expect(ids(bookOrder({ "oracle-cards": 1, "google-retail-training": 2 }))).toEqual(CODE);
  });

  it("never takes a hidden case study, whatever its number", () => {
    // WagScouts and Jungr.Dryas are hidden in the data file: no page to show
    expect(ids(bookOrder({ wagscouts: 1, jungrdryas: 2, starboard: 3 }))).toEqual(["starboard"]);
  });

  it("passes over a number that is not a number", () => {
    expect(ids(bookOrder({ starboard: Number.NaN, repothem: 1 }))).toEqual(["repothem"]);
  });
});

describe("the reading order", () => {
  it("is the book's order, then every case study left out of it", () => {
    const order = { repothem: 1, "sea-buddies": 2 };
    expect(ids(studyOrder(order))).toEqual(["repothem", "sea-buddies", ...CODE.filter((id) => id !== "repothem" && id !== "sea-buddies")]);
  });

  it("holds every case study exactly once", () => {
    const orders: WorkOrder[] = [{}, { deadgoodclub: 1 }, { starboard: 3, repothem: 3, mobilefreemondays: 1 }];
    for (const order of orders) {
      expect([...ids(studyOrder(order))].sort()).toEqual([...CODE].sort());
    }
  });

  it("is the data file's order when nothing is numbered", () => {
    expect(ids(studyOrder({}))).toEqual(CODE);
  });
});

describe("projectsById", () => {
  it("gives the case studies with these ids, in this order, passing over any other id", () => {
    expect(ids(projectsById(["repothem", "not-a-study", "starboard"]))).toEqual(["repothem", "starboard"]);
  });

  it("gives every case study with no ids", () => {
    expect(ids(projectsById(undefined))).toEqual(CODE);
    expect(ids(projectsById([]))).toEqual([]);
  });
});
