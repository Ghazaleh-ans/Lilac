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
  webServer: {
    command: "npm run build && npm start -- -H localhost -p 3100",
    url: baseURL,
    timeout: 180_000,
    // The tests play the proxy, so each one can have its own address.
    env: {
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "only-for-browser-tests-0123456789abcdef",
      CLIENT_IP_HEADER: "x-forwarded-for",
      SMTP_URL: "smtp://localhost:1025", // Always Mailpit, also when .env has a real email provider.
    },
  },
});
