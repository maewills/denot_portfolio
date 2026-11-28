import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * End-to-end analytics checks against a real production build.
 *
 *   npm run test:e2e              data requests are intercepted (nothing reaches PostHog/GA)
 *   E2E_LIVE=1 npm run test:e2e   data really goes to PostHog + GA4 and responses are checked
 *
 * The build uses NEXT_PUBLIC_ANALYTICS_FORCE=true so tracking runs on localhost.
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
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    env: { NEXT_PUBLIC_ANALYTICS_FORCE: "true", NEXT_TELEMETRY_DISABLED: "1" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
