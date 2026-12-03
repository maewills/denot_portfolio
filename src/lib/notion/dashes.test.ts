// @vitest-environment node
import { describe, expect, it } from "vitest";

import { calmDashes } from "./dashes";

/** The dashes, written as escapes so this file holds none (no-em-dash.test). */
const EM = "\u2014";
const BAR = "\u2015";
const EN = "\u2013";

describe("calmDashes", () => {
  it.each([
    [`work ${EM} and play`, "work, and play"],
    [`work${EM}and play`, "work, and play"],
    [`one ${EM} two ${EM} three`, "one, two, three"],
    [`a ${BAR} b`, "a, b"],
    [`a ${EN} b`, "a, b"],
    [`Denot ${EM} AppCraft`, "Denot, AppCraft"],
    [`a ${EM}${EM} b`, "a, b"],
    [`a\u00a0${EM}\u00a0b`, "a, b"],
  ])("makes a dash between words a comma: %s", (input, output) => {
    expect(calmDashes(input)).toBe(output);
  });

  it.each([
    [`${EM} Doctor Who`, "Doctor Who"],
    [`Wait for it ${EM}`, "Wait for it"],
    [`line one\n${EM} quoted\nend ${EM}\nnext`, "line one\nquoted\nend\nnext"],
    [`so, ${EM} then`, "so, then"],
    [`then ${EM}.`, "then."],
    [`("${EM} aside")`, '("aside")'],
    [`(${EM}aside)`, "(aside)"],
    [`aside ${EM})`, "aside)"],
  ])("drops a dash where a comma would sit badly: %s", (input, output) => {
    expect(calmDashes(input)).toBe(output);
  });

  it("keeps an en dash in a range, and leaves text with no dash as it is", () => {
    expect(calmDashes(`2019${EN}2024`)).toBe(`2019${EN}2024`);
    expect(calmDashes(`pp. 4${EN}9`)).toBe(`pp. 4${EN}9`);
    const plain = "no dashes, here";
    expect(calmDashes(plain)).toBe(plain);
    expect(calmDashes("a - b")).toBe("a - b");
  });
});
