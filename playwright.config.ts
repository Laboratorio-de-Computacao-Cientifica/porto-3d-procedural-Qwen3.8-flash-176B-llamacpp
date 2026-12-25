import { defineConfig } from "playwright/test";

// E2E runs against the dev server so Vite compiles the TypeScript scene on the fly.
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4321/",
    viewport: { width: 1280, height: 720 },
    screenshot: "off",
    video: "off",
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:4321/?debug=1",
    cwd: import.meta.dirname,
    reuseExistingServer: !process.env.CI,
  },
});
