import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: ".",
  testMatch: "household.spec.mjs",
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 90000,
  expect: { timeout: 10000 },
  outputDir: "../../test-results/mobile",
  reporter: [["list"], ["json", { outputFile: "../../test-results/report.json" }]],
  use: {
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
    actionTimeout: 10000,
    navigationTimeout: 15000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "android",
      use: {
        ...devices["Pixel 7"],
        browserName: "chromium",
        launchOptions:
          !process.env.CI && process.env.CHROMIUM
            ? { executablePath: process.env.CHROMIUM }
            : {},
      },
    },
    { name: "iphone", use: { ...devices["iPhone 15"], browserName: "webkit" } },
  ],
});
