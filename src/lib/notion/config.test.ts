import { afterEach, describe, expect, it, vi } from "vitest";

import { notionConfigured, notionDatabaseId, notionId } from "./config";

const ID = "1046f6cc-b2c1-826d-8f66-01b419bf949b";

describe("notionId", () => {
  it("reads a bare ID, with or without dashes", () => {
    expect(notionId("1046f6ccb2c1826d8f6601b419bf949b")).toBe(ID);
    expect(notionId(ID)).toBe(ID);
    expect(notionId(` ${ID.toUpperCase()} `)).toBe(ID);
  });

  it("reads the link Notion's Share → Copy link gives, view and all", () => {
    expect(notionId("https://app.notion.com/p/1046f6ccb2c1826d8f6601b419bf949b?v=aab6f6ccb2c1826db9ee08e83675ae22&source=copy_link")).toBe(ID);
    expect(notionId("https://www.notion.so/workspace/Denot-content-1046f6ccb2c1826d8f6601b419bf949b?pvs=4#heading")).toBe(ID);
  });

  it("takes the ID at the end of the path, not a hex-looking slug before it", () => {
    expect(notionId("https://www.notion.so/deadbeefdeadbeefdeadbeefdeadbeef-1046f6ccb2c1826d8f6601b419bf949b")).toBe(ID);
  });

  it("is undefined for nothing, or for something that is not an ID", () => {
    expect(notionId(undefined)).toBeUndefined();
    expect(notionId("   ")).toBeUndefined();
    expect(notionId("https://www.notion.so/no-id-here")).toBeUndefined();
  });
});

describe("notionConfigured", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("needs both the token and the database", () => {
    vi.stubEnv("NOTION_TOKEN", "");
    vi.stubEnv("NOTION_DATABASE_ID", ID);
    expect(notionConfigured()).toBe(false);
    vi.stubEnv("NOTION_TOKEN", "ntn_x");
    expect(notionConfigured()).toBe(true);
    expect(notionDatabaseId()).toBe(ID);
    vi.stubEnv("NOTION_DATABASE_ID", "not an id");
    expect(notionConfigured()).toBe(false);
  });
});
