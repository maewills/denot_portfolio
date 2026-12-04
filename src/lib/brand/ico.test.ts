// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { icoFrom, icoSizes, pngSize } from "./ico";

const square = (size: number) => sharp({ create: { width: size, height: size, channels: 4, background: "#3d1d5c" } }).png().toBuffer();

describe("an .ico", () => {
  it("holds each picture as a PNG, smallest first, and says how big each is", async () => {
    const ico = icoFrom([{ size: 48, png: await square(48) }, { size: 16, png: await square(16) }, { size: 32, png: await square(32) }]);
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(3);
    expect(icoSizes(ico)).toEqual([
      { listed: 16, width: 16, height: 16 },
      { listed: 32, width: 32, height: 32 },
      { listed: 48, width: 48, height: 48 },
    ]);
    // 32 bits a pixel, one colour plane, the pictures packed straight after the directory.
    expect(ico.readUInt16LE(6 + 4)).toBe(1);
    expect(ico.readUInt16LE(6 + 6)).toBe(32);
    expect(ico.readUInt32LE(6 + 12)).toBe(6 + 16 * 3);
  });

  it("writes 256 pixels as 0, as the format has it", async () => {
    const ico = icoFrom([{ size: 256, png: await square(256) }]);
    expect(ico.readUInt8(6)).toBe(0);
    expect(icoSizes(ico)).toEqual([{ listed: 256, width: 256, height: 256 }]);
  });

  it("refuses what it cannot hold", async () => {
    expect(() => icoFrom([{ size: 300, png: Buffer.alloc(8) }])).toThrow(/1 to 256/);
    expect(() => icoFrom([{ size: 16, png: Buffer.from("not a png at all") }])).toThrow(/not a PNG/);
    expect(() => icoSizes(Buffer.from([0, 0, 2, 0, 0, 0]))).toThrow(/Not an \.ico/);
  });

  it("reads a PNG's size from its header", async () => {
    expect(pngSize(await sharp({ create: { width: 7, height: 3, channels: 4, background: "#fff" } }).png().toBuffer())).toEqual({ width: 7, height: 3 });
  });
});
