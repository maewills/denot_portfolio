import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { defineConfig, devices } from "@playwright/test";

import { DEFAULT_COPY } from "./src/lib/copy/site-copy";

const PORT = 3100;
/** The stand-in Notion the build reads Field Notes from (e2e/support/fake-notion.mts). */
const FAKE_NOTION_PORT = 3199;
const FAKE_NOTION_DATABASE_ID = "5d1f0c0e-6a4b-4c2e-9f3a-1b2c3d4e5f60";

/** Every slot's words, for the stand-in to hold a Site Copy row for each, as
 *  the real database does once seeded. Written fresh each run, so it always
 *  matches the code. */
const SITE_COPY_FILE = join(process.cwd(), "node_modules", ".cache", "denot-e2e", "site-copy.json");
mkdirSync(join(SITE_COPY_FILE, ".."), { recursive: true });
writeFileSync(SITE_COPY_FILE, JSON.stringify(DEFAULT_COPY));

/**
 * End-to-end checks against a real production build.
 *
 *   npm run test:e2e              data requests are intercepted (nothing reaches PostHog/GA)
 *   E2E_LIVE=1 npm run test:e2e   data really goes to PostHog + GA4 and responses are checked
 *
 * The build uses NEXT_PUBLIC_ANALYTICS_FORCE=true so tracking runs on localhost,
 * and reads every word and Field Notes from a stand-in Notion started first
 * (e2e/support/fake-notion.mts), so no Notion account is needed.
 * First run on a new machine: npx playwright install chromium
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
  },
  webServer: [
    {
      command: `node --disable-warning=ExperimentalWarning e2e/support/fake-notion.mts ${FAKE_NOTION_PORT}`,
      env: { FAKE_NOTION_SITE_COPY: SITE_COPY_FILE },
      url: `http://127.0.0.1:${FAKE_NOTION_PORT}/files/megan.jpg`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npx next build && npx next start -p ${PORT}`,
      env: {
        NEXT_PUBLIC_ANALYTICS_FORCE: "true",
        NEXT_TELEMETRY_DISABLED: "1",
        NOTION_TOKEN: "ntn_e2e_stand_in",
        NOTION_DATABASE_ID: FAKE_NOTION_DATABASE_ID,
        NOTION_API_BASE_URL: `http://127.0.0.1:${FAKE_NOTION_PORT}`,
        REVALIDATION_SECRET: "e2e-revalidation-secret",
      },
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 300_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
