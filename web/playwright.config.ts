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
  // The CI runner draws the glass effects on its CPU, which slows every step down.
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
    // Animations end at once, so steps need not wait for things to settle; slow CPUs gain most.
    reducedMotion: "reduce",
    // The CI runner has no graphics card. Maps then show their fallback and the form takes the
    // place from the GPS, which the scenarios use anyway; drawing WebGL in software was slower.
    launchOptions: process.env.CI ? { args: ["--disable-gpu"] } : {},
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
