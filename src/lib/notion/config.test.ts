import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanToken, isNotionNotFound, notionConfigured, notionDatabaseId, notionErrorText, notionId, notionRefusal, notionSetupProblem, undashedId } from "./config";

const ID = "12345678-90ab-4cde-8f01-23456789abcd";

describe("notionId", () => {
  it("reads a bare ID, with or without dashes", () => {
    expect(notionId("1234567890ab4cde8f0123456789abcd")).toBe(ID);
    expect(notionId(ID)).toBe(ID);
    expect(notionId(` ${ID.toUpperCase()} `)).toBe(ID);
  });

  it("reads the link Notion's Share → Copy link gives, view and all", () => {
    expect(notionId("https://app.notion.com/p/1234567890ab4cde8f0123456789abcd?v=fedcba98765443218fedcba987654321&source=copy_link")).toBe(ID);
    expect(notionId("https://www.notion.so/workspace/Denot-content-1234567890ab4cde8f0123456789abcd?pvs=4#heading")).toBe(ID);
  });

  it("takes the ID at the end of the path, not a hex-looking slug before it", () => {
    expect(notionId("https://www.notion.so/deadbeefdeadbeefdeadbeefdeadbeef-1234567890ab4cde8f0123456789abcd")).toBe(ID);
  });

  it("reads a value pasted with quotes round it, or a link with a word after the ID", () => {
    expect(notionId(`"${ID}"`)).toBe(ID);
    expect(notionId("'https://app.notion.com/p/1234567890ab4cde8f0123456789abcd?pvs=4'")).toBe(ID);
    expect(notionId("https://www.notion.so/workspace/Denot-content-1234567890ab4cde8f0123456789abcd/edit")).toBe(ID);
  });

  it("reads an ID with invisible characters round it or inside the link", () => {
    expect(notionId(`\u200b${ID}\u200b`)).toBe(ID);
    expect(notionId("https://notion.so/1234567890ab4cde8f0123456789abcd\u200b")).toBe(ID);
    expect(notionId("\ufeffhttps://notion.so/1234567890ab4cde8f0123456789abcd\u00a0")).toBe(ID);
    expect(notionId("1234567890ab4cde\u200b8f0123456789abcd")).toBe(ID);
  });

  it("finds the ID in the middle of other words, but not inside a longer run", () => {
    expect(notionId("db = 1234567890ab4cde8f0123456789abcd please")).toBe(ID);
    expect(notionId("1234567890ab4cde8f0123456789abcdab")).toBeUndefined();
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
    vi.stubEnv("NOTION_DATABASE_ID", "1234567890ab4cde8fO123456789abcd\u200b!");
    expect(notionSetupProblem()).toContain('"1234567890ab4cde8fO123456789abcd\\u200b!"');
    vi.stubEnv("NOTION_DATABASE_ID", ID);
    expect(notionSetupProblem()).toBeUndefined();
  });
});

describe("the token", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is read without what rides along when it is pasted", () => {
    expect(cleanToken(" ntn_abc123 ")).toBe("ntn_abc123");
    expect(cleanToken('"ntn_abc123"')).toBe("ntn_abc123");
    expect(cleanToken("Bearer ntn_abc123")).toBe("ntn_abc123");
    expect(cleanToken("\u200bntn_abc123\ufeff")).toBe("ntn_abc123");
    expect(cleanToken("  ")).toBeUndefined();
  });

  it("is reported when it doesn't look like a Notion secret, by length only", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NOTION_DATABASE_ID", ID);
    vi.stubEnv("NOTION_TOKEN", "pk_live_somethingelse");
    const problem = notionSetupProblem()!;
    expect(problem).toMatch(/doesn't look like a Notion integration secret \(21 characters/);
    expect(problem).not.toContain("pk_live");
    vi.stubEnv("NOTION_TOKEN", "secret_older_style");
    expect(notionSetupProblem()).toBeUndefined();
  });

  it("names what Notion's refusal means, never the token", () => {
    expect(notionRefusal({ status: 401, code: "unauthorized" }, "database")).toMatch(/^Notion refused NOTION_TOKEN/);
    expect(notionRefusal({ status: 404, code: "object_not_found" }, "database")).toMatch(/Connections/);
    expect(notionRefusal({ status: 403, code: "restricted_resource" }, "page")).toMatch(/Read content/);
    expect(notionRefusal(new Error("socket hang up"), "database")).toBeUndefined();
  });

  it("says what a 404 means by what was asked for: only the database's is a missing connection", () => {
    const gone = Object.assign(new Error("Could not find block with ID: b1."), { status: 404, code: "object_not_found" });
    expect(notionRefusal(gone, "database")).toMatch(/isn't connected to it/);
    for (const asked of ["page", "block"] as const) {
      const text = notionRefusal(gone, asked)!;
      expect(text).toMatch(new RegExp(`^Notion can't find the ${asked} \\(Could not find block with ID: b1\\.\\): it has been deleted`));
      expect(text).not.toMatch(/isn't connected/);
    }
    expect(notionRefusal(gone, "anything")).toMatch(/^Notion can't find what was asked for \(Could not find block with ID: b1\.\)\. If that is the database/);
  });

  it("tells a page or block that is gone from other failures, and words any failure", () => {
    expect(isNotionNotFound({ status: 404 })).toBe(true);
    expect(isNotionNotFound({ code: "object_not_found" })).toBe(true);
    expect(isNotionNotFound({ status: 429 })).toBe(false);
    expect(isNotionNotFound(null)).toBe(false);
    expect(notionErrorText({ status: 401, code: "unauthorized" }, "database")).toMatch(/^Notion refused NOTION_TOKEN/);
    expect(notionErrorText(new Error("socket hang up"), "page")).toBe("socket hang up");
  });
});

describe("undashedId", () => {
  it("is the dashed ID without its dashes, and notionId takes it back", () => {
    expect(undashedId(ID)).toBe("1234567890ab4cde8f0123456789abcd");
    expect(undashedId(undashedId(ID))).toBe("1234567890ab4cde8f0123456789abcd");
    expect(notionId(undashedId(ID))).toBe(ID);
  });
});
