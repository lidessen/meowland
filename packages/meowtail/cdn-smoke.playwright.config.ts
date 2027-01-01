import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser/cdn-smoke",
  outputDir: "./test-results/cdn-smoke",
  fullyParallel: false,
  use: {
    ...devices["Desktop Chrome"],
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
