import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "jsdom",
    // Analytics only runs on production hostnames, so tests run "on" denot.app.
    environmentOptions: { jsdom: { url: "https://denot.app/" } },
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "scripts/**/*.test.ts", "*.config.test.ts"],
    restoreMocks: true,
    // posthog-js ships ES modules as .mjs, which Vitest would otherwise leave
    // to Node, whose cache vi.resetModules() can't clear: every page load in
    // posthog-consent.test.ts would get the one instance, already started.
    server: { deps: { inline: ["posthog-js"] } },
  },
});
