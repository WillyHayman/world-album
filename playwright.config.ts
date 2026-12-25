import { defineConfig, devices } from "@playwright/test";

// Tests talk to the same local Supabase as the app.
process.loadEnvFile(".env.local");
const port = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${port}`,
    url: `http://localhost:${port}/api/health`,
    timeout: 120_000,
    env: { ENABLE_PSEUDO_LOCALE: "true" },
  },
});
