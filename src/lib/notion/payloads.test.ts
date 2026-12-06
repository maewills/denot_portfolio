import { describe, expect, it } from "vitest";

import { filePayloadOf, payloadOf, richTextOf } from "./payloads";

const run = (text: string) => ({ plain_text: text });

describe("payloadOf", () => {
  it("reads the payload a type names, only when the block is of that type", () => {
    const callout = { type: "callout", callout: { rich_text: [run("hi")], icon: { type: "emoji", emoji: "x" } } };
    expect(payloadOf(callout, "callout")?.icon).toEqual({ type: "emoji", emoji: "x" });
    expect(payloadOf(callout, "paragraph")).toBeUndefined();
  });

  it("reads the block's own payload when no type is named, or an empty one", () => {
    expect(payloadOf({ type: "to_do", to_do: { checked: true } }).checked).toBe(true);
    expect(payloadOf({ type: "divider" })).toEqual({});
    expect(payloadOf({})).toEqual({});
  });

  it("gives a synced copy's original", () => {
    expect(payloadOf({ type: "synced_block", synced_block: { synced_from: { block_id: "b1" } } }, "synced_block")?.synced_from?.block_id).toBe("b1");
  });
});

describe("richTextOf", () => {
  it("gives the runs of any block that has words, and none for one without", () => {
    expect(richTextOf({ type: "heading_2", heading_2: { rich_text: [run("A")] } })).toEqual([run("A")]);
    expect(richTextOf({ type: "image", image: { caption: [run("c")] } })).toEqual([]);
  });
});

describe("filePayloadOf", () => {
  it("reads a block's file as Notion holds it", () => {
    const block = { type: "image", image: { type: "file", file: { url: "https://x/y.png", expiry_time: "t" } } };
    expect(filePayloadOf(block)?.file?.url).toBe("https://x/y.png");
    expect(filePayloadOf({ type: "image" })).toBeUndefined();
  });
});
