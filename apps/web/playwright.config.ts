import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3100"; // Not 3000, so the tests never open a running dev server.

export default defineConfig({
  testDir: "e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: devices["Pixel 7"] },
    { name: "desktop", use: devices["Desktop Chrome"] },
  ],
  webServer: { command: "npm run build && npm start -- -p 3100", url: baseURL, timeout: 180_000 },
});
