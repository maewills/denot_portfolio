// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { mediaName, mediaUrl, signMedia, stillFresh, verifyMedia, FRESH_MS } from "./media";
import { mediaWidth, pictureProps } from "./display-widths";
import { fetchable, fetchPublic, isPrivateAddress, NOT_PUBLIC, outbound } from "@/lib/http/outbound";
import type { MediaRef } from "@/lib/notion/types";

const ref: MediaRef = { owner: "page", id: "1046f6cc-b2c1-826d-8f66-01b419bf949b", field: "cover", v: "2026-11-27T10:00:00.000Z" };

describe("signed media addresses", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("round-trips a reference signed with the site's key, saying once that it is the Notion token's", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("MEDIA_SIGNING_KEY", "");
    vi.stubEnv("NOTION_TOKEN", "ntn_secret");
    expect(verifyMedia(signMedia(ref))).toEqual(ref);
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0][0])).toContain("MEDIA_SIGNING_KEY is not set");
    warn.mockRestore();
    const prop: MediaRef = { ...ref, owner: "page", field: "prop", prop: "Image", index: 2, external: "https://example.com/a.png" };
    expect(verifyMedia(signMedia(prop))).toEqual(prop);
  });

  it("refuses a token that was changed, or signed with another key", () => {
    vi.stubEnv("NOTION_TOKEN", "ntn_secret");
    const token = signMedia(ref);
    const [body, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ o: "p", i: "0".repeat(32), f: "c", v: "x", x: "https://evil.example/" })).toString("base64url");
    expect(verifyMedia(`${forged}.${sig}`)).toBeNull();
    expect(verifyMedia(`${body}.${sig.slice(0, -2)}AA`)).toBeNull();
    vi.stubEnv("MEDIA_SIGNING_KEY", "another key");
    expect(verifyMedia(token)).toBeNull();
  });

  it("refuses a signed token whose field is a name every object has", async () => {
    vi.stubEnv("MEDIA_SIGNING_KEY", "a key");
    const { createHash, createHmac } = await import("node:crypto");
    const secret = createHash("sha256").update("media-v1:a key").digest();
    const body = Buffer.from(JSON.stringify({ o: "p", i: "0".repeat(32), f: "toString", v: "x" })).toString("base64url");
    const sig = createHmac("sha256", secret).update(body).digest().subarray(0, 16).toString("base64url");
    expect(verifyMedia(`${body}.${sig}`)).toBeNull();
    // the same, with a real field, is let through: the signature is right
    const real = Buffer.from(JSON.stringify({ o: "p", i: "0".repeat(32), f: "c", v: "x" })).toString("base64url");
    expect(verifyMedia(`${real}.${createHmac("sha256", secret).update(real).digest().subarray(0, 16).toString("base64url")}`)).not.toBeNull();
  });

  it("signs nothing without a secret, so no address verifies", () => {
    vi.stubEnv("NOTION_TOKEN", "");
    vi.stubEnv("MEDIA_SIGNING_KEY", "");
    expect(signMedia(ref).endsWith(".")).toBe(true);
    expect(verifyMedia(signMedia(ref))).toBeNull();
  });

  it("names the file for the address's end", () => {
    vi.stubEnv("NOTION_TOKEN", "ntn_secret");
    expect(mediaName({ ...ref, name: "My Photo (1).JPG" })).toBe("my-photo-1.jpg");
    expect(mediaName({ ...ref, external: "https://example.com/a/b/Moon%20Rise.png?x=1" })).toBe("moon-rise.png");
    expect(mediaUrl(ref, "cover")).toMatch(/^\/media\/[\w-]+\.[\w-]+\/cover$/);
  });

  it("uses Notion's answer for 50 minutes, and never past an address's expiry", () => {
    expect(stillFresh(0, undefined, FRESH_MS - 1)).toBe(true);
    expect(stillFresh(0, undefined, FRESH_MS)).toBe(false);
    expect(stillFresh(0, 120_000, 61_000)).toBe(false);
  });
});

describe("picture sizes", () => {
  it("rounds a width up to one the server makes", () => {
    expect(mediaWidth(641)).toBe(960);
    expect(mediaWidth(99999)).toBe(1920);
    expect(mediaWidth(0)).toBeUndefined();
  });

  it("offers a media picture at every width, and leaves other addresses alone", () => {
    const p = pictureProps("/media/abc.def/cover", "100vw");
    expect(p.srcSet).toContain("/media/abc.def/cover?w=64 64w");
    expect(p.loading).toBe("lazy");
    expect(pictureProps("/moon.png", 200)).toEqual({ src: "/moon.png", loading: "lazy", decoding: "async" });
    expect(pictureProps("/media/a.b/c", 72, { eager: true }).srcSet).toBe("/media/a.b/c?w=128 1x, /media/a.b/c?w=256 2x");
  });

  it("fetches the picture a page opens on first, and every other one lazily", () => {
    expect(pictureProps("/media/a.b/c", "100vw", { eager: true })).toMatchObject({ loading: "eager", fetchPriority: "high" });
    expect(pictureProps("/media/a.b/c", "100vw")).not.toHaveProperty("fetchPriority");
    expect(pictureProps("/media/a.b/c", "100vw").loading).toBe("lazy");
  });
});

describe("outbound fetches", () => {
  it("knows a private address in any of its spellings", () => {
    for (const ip of ["127.0.0.1", "10.0.0.1", "169.254.169.254", "192.168.1.1", "::1", "::ffff:127.0.0.1", "fd00::1", "64:ff9b::a9fe:a9fe"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    expect(isPrivateAddress("8.8.8.8")).toBe(false);
  });

  it("fetches https on public hosts only, and the stand-in Notion under test", async () => {
    const resolve = async (host: string) => (host === "inside.example" ? ["10.0.0.5"] : ["93.184.216.34"]);
    expect(await fetchable("https://files.example/a.png", { resolve })).toBe(true);
    expect(await fetchable("http://files.example/a.png", { resolve })).toBe(false);
    expect(await fetchable("https://inside.example/a.png", { resolve })).toBe(false);
    expect(await fetchable("https://localhost/a.png", { resolve })).toBe(false);
    expect(await fetchable("https://user:pass@files.example/", { resolve })).toBe(false);
    expect(await fetchable("http://127.0.0.1:3199/files/a.png", { standIn: "http://127.0.0.1:3199", resolve })).toBe(true);
  });

  describe("fetchPublic", () => {
    // public addresses written as numbers, so nothing is looked up
    const HOST = "https://93.184.216.34";
    afterEach(() => {
      outbound.send = null;
    });

    it("gives the host's answer, whatever it says", async () => {
      outbound.send = async () => new Response("gone", { status: 404 });
      const fetched = await fetchPublic(`${HOST}/a.png`, {});
      expect(fetched.kind).toBe("answer");
      expect(fetched.kind === "answer" && fetched.response.status).toBe(404);
    });

    it("follows a redirect to a public host, and refuses one to a private host, or a fourth", async () => {
      outbound.send = async (url) => (url.endsWith("/a.png") ? new Response(null, { status: 302, headers: { location: "/b.png" } }) : new Response("b"));
      expect((await fetchPublic(`${HOST}/a.png`, {})).kind).toBe("answer");
      outbound.send = async () => new Response(null, { status: 302, headers: { location: "https://10.0.0.5/b.png" } });
      expect(await fetchPublic(`${HOST}/a.png`, {})).toEqual({ kind: "refused" });
      let hops = 0;
      outbound.send = async () => new Response(null, { status: 302, headers: { location: `/${++hops}.png` } });
      expect(await fetchPublic(`${HOST}/a.png`, {})).toEqual({ kind: "refused" });
      expect(hops).toBe(4);
    });

    it("says a connection refused as it was made is refused, and any other failure unreachable, never throwing", async () => {
      outbound.send = async () => {
        throw Object.assign(new Error("inside"), { code: NOT_PUBLIC });
      };
      expect(await fetchPublic(`${HOST}/a.png`, {})).toEqual({ kind: "refused" });
      const reset = Object.assign(new Error("socket hang up"), { code: "ECONNRESET" });
      outbound.send = async () => {
        throw reset;
      };
      expect(await fetchPublic(`${HOST}/a.png`, {})).toEqual({ kind: "unreachable", error: reset });
      expect(await fetchPublic("http://93.184.216.34/a.png", {})).toEqual({ kind: "refused" });
    });
  });
});
