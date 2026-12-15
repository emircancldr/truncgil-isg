import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against a running web app and API with the demo data
 * (SPRING_PROFILES_ACTIVE=local,demo). They need DEMO_PASSWORD, the password of every demo user.
 * E2E_BASE_URL points them at another address than `pnpm dev`'s.
 */
export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  forbidOnly: !!process.env.CI,
  // The CI runner draws maps in software, which slows every step down.
  timeout: process.env.CI ? 90_000 : 30_000,
  expect: { timeout: process.env.CI ? 20_000 : 5_000 },
  retries: process.env.CI ? 1 : 0,
  // One API and one database behind every test: they run one after another.
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // The Chrome installed on the computer or the CI runner, so no browser download is needed.
    channel: "chrome",
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Maps draw with WebGL; the CI runner has no graphics card and needs the software renderer.
    launchOptions: process.env.CI
      ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
      : {},
  },
  projects: [
    { name: "sign-in", testMatch: /auth\.setup\.ts/ },
    {
      name: "chrome",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
      dependencies: ["sign-in"],
    },
  ],
});
