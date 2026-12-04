/**
 * The .ico container favicons come in: a short directory, then each size's
 * picture as a PNG (which every browser, and Windows since Vista, reads).
 * https://en.wikipedia.org/wiki/ICO_(file_format)
 */

export type IcoImage = { size: number; png: Buffer };

const HEADER = 6;
const ENTRY = 16;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** One .ico holding each of these square PNGs, smallest first. */
export function icoFrom(images: IcoImage[]): Buffer {
  const sorted = [...images].sort((a, b) => a.size - b.size);
  const head = Buffer.alloc(HEADER + ENTRY * sorted.length);
  head.writeUInt16LE(0, 0); // reserved
  head.writeUInt16LE(1, 2); // 1: an icon (2 is a cursor)
  head.writeUInt16LE(sorted.length, 4);
  let offset = head.length;
  sorted.forEach(({ size, png }, i) => {
    if (!Number.isInteger(size) || size < 1 || size > 256) throw new Error(`An icon is 1 to 256 pixels across, not ${size}`);
    if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`The ${size} pixel picture is not a PNG`);
    const at = HEADER + ENTRY * i;
    head.writeUInt8(size % 256, at); // width; 0 means 256
    head.writeUInt8(size % 256, at + 1); // height
    head.writeUInt8(0, at + 2); // no palette
    head.writeUInt8(0, at + 3); // reserved
    head.writeUInt16LE(1, at + 4); // colour planes
    head.writeUInt16LE(32, at + 6); // bits per pixel
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...sorted.map(({ png }) => png)]);
}

/** What an .ico holds: each picture's size, as its directory and the PNG itself say. */
export function icoSizes(ico: Buffer): { listed: number; width: number; height: number }[] {
  if (ico.readUInt16LE(0) !== 0 || ico.readUInt16LE(2) !== 1) throw new Error("Not an .ico");
  const count = ico.readUInt16LE(4);
  return Array.from({ length: count }, (_, i) => {
    const at = HEADER + ENTRY * i;
    const png = ico.subarray(ico.readUInt32LE(at + 12), ico.readUInt32LE(at + 12) + ico.readUInt32LE(at + 8));
    if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`Picture ${i + 1} is not a PNG`);
    return { listed: ico.readUInt8(at) || 256, ...pngSize(png) };
  });
}

/** A PNG's width and height, from its header. */
export function pngSize(png: Buffer): { width: number; height: number } {
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error("Not a PNG");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}
