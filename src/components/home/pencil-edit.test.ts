import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { crossedOut, underlined } from "./pencil-edit";

describe("the Intro card's pencil edit", () => {
  it("crosses out the set-up's quoted words, the marks and all", () => {
    expect(crossedOut(DEFAULT_COPY["intro.card.1"])).toEqual({
      before: "At Denot the job isn't simply to ",
      marked: '"build the thing."',
      after: "",
    });
    // curly quotes too, and the words after them kept
    expect(crossedOut("Not “ship it”, but shape it.")).toEqual({ before: "Not ", marked: "“ship it”", after: ", but shape it." });
    // only the first quoted phrase
    expect(crossedOut('Not "this" or "that".')?.marked).toBe('"this"');
  });

  it("crosses out nothing in a line that quotes nothing", () => {
    expect(crossedOut("At Denot the job is the shape.")).toBeNull();
    expect(crossedOut('An open " mark alone')).toBeNull();
    expect(crossedOut("")).toBeNull();
  });

  it("underlines the turn from the thing it finds", () => {
    expect(underlined(DEFAULT_COPY["intro.card.2"])).toEqual({ before: "It's finding ", marked: "the shape of it.", after: "" });
    expect(underlined("It's finding a shape.")).toEqual({ before: "It's finding ", marked: "a shape.", after: "" });
    expect(underlined("It's finding an angle.").marked).toBe("an angle.");
    // a word that only holds an article is no article
    expect(underlined("Theory is finding answers.").marked).toBe("Theory is finding answers.");
    // starting with one, all of it
    expect(underlined("The shape of it.")).toEqual({ before: "", marked: "The shape of it.", after: "" });
  });

  it("underlines a turn that names nothing so whole", () => {
    expect(underlined("It's finding its shape.")).toEqual({ before: "", marked: "It's finding its shape.", after: "" });
  });
});
