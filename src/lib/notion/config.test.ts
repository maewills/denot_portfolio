import { afterEach, describe, expect, it, vi } from "vitest";

import { notionConfigured, notionDatabaseId, notionId, notionSetupProblem } from "./config";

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

  it("reads a value pasted with quotes round it, or a link with a word after the ID", () => {
    expect(notionId(`"${ID}"`)).toBe(ID);
    expect(notionId("'https://app.notion.com/p/1046f6ccb2c1826d8f6601b419bf949b?pvs=4'")).toBe(ID);
    expect(notionId("https://www.notion.so/workspace/Denot-content-1046f6ccb2c1826d8f6601b419bf949b/edit")).toBe(ID);
  });

  it("reads an ID with invisible characters round it or inside the link", () => {
    expect(notionId(`\u200b${ID}\u200b`)).toBe(ID);
    expect(notionId("https://notion.so/1046f6ccb2c1826d8f6601b419bf949b\u200b")).toBe(ID);
    expect(notionId("\ufeffhttps://notion.so/1046f6ccb2c1826d8f6601b419bf949b\u00a0")).toBe(ID);
    expect(notionId("1046f6ccb2c1826d\u200b8f6601b419bf949b")).toBe(ID);
  });

  it("finds the ID in the middle of other words, but not inside a longer run", () => {
    expect(notionId("db = 1046f6ccb2c1826d8f6601b419bf949b please")).toBe(ID);
    expect(notionId("1046f6ccb2c1826d8f6601b419bf949bab")).toBeUndefined();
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

describe("notionSetupProblem", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("names what is missing, and the environment, without the values", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NOTION_TOKEN", "");
    vi.stubEnv("NOTION_DATABASE_ID", ID);
    expect(notionSetupProblem()).toMatch(/^NOTION_TOKEN is not set for this deployment \(environment: production\)/);
    vi.stubEnv("NOTION_TOKEN", "ntn_secret_value");
    vi.stubEnv("NOTION_DATABASE_ID", "");
    expect(notionSetupProblem()).toMatch(/^NOTION_DATABASE_ID is not set/);
    vi.stubEnv("NOTION_DATABASE_ID", "Denot content");
    const problem = notionSetupProblem()!;
    expect(problem).toMatch(/has no Notion ID in it. It reads "Denot content" \(13 characters\)/);
    expect(problem).not.toContain("ntn_secret_value");
    // a mistyped ID is shown as it is, with an invisible character spelled out
    vi.stubEnv("NOTION_DATABASE_ID", "1046f6ccb2c1826d8f66O1b419bf949b\u200b!");
    expect(notionSetupProblem()).toContain('"1046f6ccb2c1826d8f66O1b419bf949b\\u200b!"');
    vi.stubEnv("NOTION_DATABASE_ID", ID);
    expect(notionSetupProblem()).toBeUndefined();
  });
});
