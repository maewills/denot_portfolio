// @vitest-environment node
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MAX_RESIZE_BYTES, RESIZABLE, resizeToWebp, sourceAt } from "./media-resize";

describe("sourceAt", () => {
  it("returns the address as it is with no width", () => {
    expect(sourceAt("https://images.unsplash.com/photo-1", undefined)).toBe("https://images.unsplash.com/photo-1");
    expect(sourceAt("https://images.unsplash.com/photo-1", 0)).toBe("https://images.unsplash.com/photo-1");
  });

  it("asks a sizing host for the width, never wider than the original", () => {
    const out = new URL(sourceAt("https://images.unsplash.com/photo-1?ixid=abc&w=4000", 640));
    expect(out.hostname).toBe("images.unsplash.com");
    expect(out.searchParams.get("w")).toBe("640");
    expect(out.searchParams.get("fit")).toBe("max");
    expect(out.searchParams.get("q")).toBe("85");
    expect(out.searchParams.get("fm")).toBe("jpg");
    expect(out.searchParams.get("ixid")).toBe("abc");
  });

  it("does the same for plus.unsplash.com", () => {
    expect(new URL(sourceAt("https://plus.unsplash.com/premium-1", 320)).searchParams.get("w")).toBe("320");
  });

  it("leaves other hosts, plain http and unreadable addresses alone", () => {
    expect(sourceAt("https://example.com/a.jpg", 640)).toBe("https://example.com/a.jpg");
    expect(sourceAt("http://images.unsplash.com/photo-1", 640)).toBe("http://images.unsplash.com/photo-1");
    expect(sourceAt("not a url", 640)).toBe("not a url");
  });
});

describe("RESIZABLE and MAX_RESIZE_BYTES", () => {
  it("names still raster types only", () => {
    for (const type of ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/avif", "image/tiff", "IMAGE/PNG"]) expect(RESIZABLE.test(type)).toBe(true);
    for (const type of ["image/gif", "image/svg+xml", "application/pdf", "image/png; x"]) expect(RESIZABLE.test(type)).toBe(false);
  });

  it("is 40 MiB", () => {
    expect(MAX_RESIZE_BYTES).toBe(40 * 1024 * 1024);
  });
});

/** A photograph-like picture (smooth gradients), which a PNG keeps large and WebP makes small. */
async function photoPng(width: number, height: number): Promise<Buffer> {
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      pixels[i] = Math.round(127 + 127 * Math.sin(x / 7));
      pixels[i + 1] = Math.round(127 + 127 * Math.cos(y / 5));
      pixels[i + 2] = (x * y) % 256;
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

describe("resizeToWebp", () => {
  it("makes a still picture the width asked for, as WebP", async () => {
    const input = await photoPng(400, 200);
    const out = await resizeToWebp(input, 100);
    expect(out).not.toBeNull();
    const meta = await sharp(out!).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(50);
    expect(out!.length).toBeLessThan(input.length);
  });

  it("never makes a picture wider than it is", async () => {
    const input = await photoPng(120, 60);
    const out = await resizeToWebp(input, 2000);
    expect(out).not.toBeNull();
    expect((await sharp(out!).metadata()).width).toBe(120);
  });

  it("sends the original when the result is no smaller", async () => {
    // a WebP at the lowest quality is smaller than the same picture at the route's quality
    const input = await sharp(await photoPng(200, 100)).webp({ quality: 1 }).toBuffer();
    expect(await resizeToWebp(input, 200)).toBeNull();
  });

  it("leaves a moving picture alone", async () => {
    const frames = await Promise.all([photoPng(200, 100), sharp(await photoPng(200, 100)).negate().png().toBuffer()]);
    const moving = await sharp(frames, { join: { animated: true } }).webp().toBuffer();
    expect((await sharp(moving).metadata()).pages).toBe(2);
    expect(await resizeToWebp(moving, 50)).toBeNull();
  });

  it("leaves a drawing alone, whatever it was sent as", async () => {
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="red"/>${"<!-- pad -->".repeat(200)}</svg>`);
    expect(await resizeToWebp(svg, 100)).toBeNull();
  });

  it("returns null, never throws, for a file it cannot read, and says why in the log", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await resizeToWebp(Buffer.from("definitely not a picture"), 100)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toMatch(/^\[media\] A picture could not be made 100px wide, so it is sent as uploaded: .+/);
  });

  it("refuses a picture claiming more than 50 megapixels, and says so in the log", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // 8000 x 8000 = 64 megapixels in a few kilobytes
    const bomb = await sharp({ create: { width: 8000, height: 8000, channels: 3, background: "#000" } }).png({ compressionLevel: 9 }).toBuffer();
    expect(await resizeToWebp(bomb, 100)).toBeNull();
    expect(warn.mock.calls[0][0]).toMatch(/pixel limit/i);
  }, 20000);

  it("says nothing in the log for a picture it leaves alone on purpose", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80"/></svg>`);
    expect(await resizeToWebp(svg, 10)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("on a host without sharp", () => {
  afterEach(() => {
    vi.doUnmock("sharp");
    vi.resetModules();
  });

  it("sends every original, and says why in the log once", async () => {
    vi.resetModules();
    vi.doMock("sharp", () => {
      throw new Error("Could not load the sharp module using the linux-x64 runtime");
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { loadSharp, resizeToWebp: resize } = await import("./media-resize");
    const input = await photoPng(40, 20);
    expect(await resize(input, 10)).toBeNull();
    expect(await resize(input, 20)).toBeNull();
    expect(await loadSharp()).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toMatch(/^\[media\] sharp could not be loaded, so pictures are sent as uploaded, at full size: [^]+/);
  });
});
