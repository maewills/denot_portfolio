import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, expect, test, type BrowserContext, type Page } from "@playwright/test";

import { AnalyticsRecorder, acceptAll } from "./support/analytics";

/**
 * Who reloaded the page, as page_reloaded tells it (src/lib/analytics/reloads.ts),
 * when it was not the site and not the visitor: a browser extension, real
 * and loaded into a real Chromium. The three ways one can reload a page
 * read three different ways, which is what makes the event worth reading
 * (docs/analytics.md, "Why did a page reload?").
 *
 * The extension is written out for the test: on a page of the site, once
 * analytics have been accepted, it reloads the page the way sessionStorage's
 * `e2e-reload-by` says, once.
 */
const MANIFEST = {
  manifest_version: 3,
  name: "Reloads the page (e2e stand-in for a browser extension)",
  version: "1.0",
  permissions: ["tabs"],
  background: { service_worker: "background.js" },
  content_scripts: [{ matches: ["http://localhost/*"], js: ["content.js"], run_at: "document_idle" }],
  web_accessible_resources: [{ resources: ["in-page.js"], matches: ["http://localhost/*"] }],
};

/** The extension's own script: it runs beside the page's, where the page cannot see it. */
const CONTENT_SCRIPT = `
(async () => {
  const told = () => sessionStorage.getItem("e2e-reload-by");
  const until = Date.now() + 30000;
  while (!told() || localStorage.getItem("analytics-consent") !== "true") {
    if (Date.now() > until) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const how = told();
  sessionStorage.removeItem("e2e-reload-by"); // once: the page that loads is left alone
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (how === "content-script") location.reload();
  if (how === "background") chrome.runtime.sendMessage("reload");
  if (how === "in-page") {
    const script = document.createElement("script");
    script.src = chrome.runtime.getURL("in-page.js");
    document.documentElement.appendChild(script);
  }
})();
`;
/** The extension's background: it reloads the tab from outside the page altogether. */
const BACKGROUND = `chrome.runtime.onMessage.addListener((message, sender) => { if (message === "reload") chrome.tabs.reload(sender.tab.id); });`;
/** A script the extension puts into the page: it runs as the page's own does. */
const IN_PAGE = `(function reloadsFromTheExtension() { location.reload(); })();`;

let context: BrowserContext;

test.beforeAll(async ({}, testInfo) => {
  const extension = testInfo.outputPath("extension");
  mkdirSync(extension, { recursive: true });
  writeFileSync(join(extension, "manifest.json"), JSON.stringify(MANIFEST));
  writeFileSync(join(extension, "content.js"), CONTENT_SCRIPT);
  writeFileSync(join(extension, "background.js"), BACKGROUND);
  writeFileSync(join(extension, "in-page.js"), IN_PAGE);
  // Extensions load only into the full Chromium (the default headless shell has none).
  context = await chromium.launchPersistentContext(testInfo.outputPath("profile"), {
    channel: "chromium",
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
});

test.afterAll(async () => {
  await context?.close();
});

/** A first visit to the home page that accepts analytics, and is then reloaded by the extension, `how`. */
async function reloadedBy(how: "content-script" | "background" | "in-page", baseURL: string) {
  const page: Page = await context.newPage();
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto(`${baseURL}/`);
  await page.evaluate(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  await page.reload();
  expect(rec.posthogEvent("page_reloaded")).toBeUndefined(); // nothing accepted yet, nothing said
  const loaded = page.waitForEvent("load", { timeout: 30_000 });
  await page.evaluate((by) => window.sessionStorage.setItem("e2e-reload-by", by), how);
  await acceptAll(page);
  await loaded;
  await expect.poll(() => rec.posthogEvent("page_reloaded")).toBeTruthy();
  const { properties } = rec.posthogEvent("page_reloaded")!;
  await page.close();
  return properties;
}

test.describe("a browser extension reloads the page: page_reloaded says how far the page could see", () => {
  test("from its own script, beside the page's: asked for by script, from where the page cannot see", async ({ baseURL }) => {
    const said = await reloadedBy("content-script", baseURL!);
    expect(said).toMatchObject({ left_by: "script", left_as: "reload", reload_key: false });
    expect(said).not.toHaveProperty("left_from");
  });

  test("from its background: nothing in the page asked, and the visitor's hands were not on it", async ({ baseURL }) => {
    const said = await reloadedBy("background", baseURL!);
    expect(said).toMatchObject({ left_by: "browser", reload_key: false });
    expect(said.pointer).not.toBe("top");
    expect(said).not.toHaveProperty("left_as");
    expect(said).not.toHaveProperty("left_from");
  });

  test("from a script it put into the page: named, with the extension's own address", async ({ baseURL }) => {
    const said = await reloadedBy("in-page", baseURL!);
    expect(said).toMatchObject({ left_by: "script", left_as: "reload" });
    expect(said.left_from).toMatch(/^reloadsFromTheExtension chrome-extension:\/\/[a-p]{32}\/in-page\.js:\d+:\d+/);
  });
});
