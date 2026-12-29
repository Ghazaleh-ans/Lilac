import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

// The file that Docker Compose reads, so the password and the port are the ones Postgres has.
process.loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
const { POSTGRES_PASSWORD, POSTGRES_PORT } = process.env;

const baseURL = "http://localhost:3100"; // Not 3000, so the tests never open a running dev server.

// The tests play the proxy, so each one can have its own address.
export const env = {
  // Always a database of their own, also when DATABASE_URL in .env points to another one.
  DATABASE_URL: `postgres://lilac:${POSTGRES_PASSWORD}@localhost:${POSTGRES_PORT || 5432}/lilac_e2e`,
  BETTER_AUTH_URL: baseURL,
  BETTER_AUTH_SECRET: "only-for-browser-tests-0123456789abcdef",
  CLIENT_IP_HEADER: "x-forwarded-for",
  GOOGLE_CLIENT_ID: "", // Without the keys, also when .env has them.
  SMTP_URL: "smtp://localhost:1025", // Always Mailpit, also when .env has a real email provider.
};

export default defineConfig({
  testDir: "e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: devices["Pixel 7"] },
    { name: "desktop", use: devices["Desktop Chrome"] },
  ],
  webServer: [
    {
      command: "node e2e/create-database.ts && npm run db:migrate && npm run build && npm start -- -H localhost -p 3100",
      url: baseURL,
      timeout: 180_000,
      env,
    },
    // The same build with made-up Google keys, for google.spec.ts. Playwright starts it when the first one is ready.
    {
      command: "npm start -- -H localhost -p 3101",
      url: "http://localhost:3101",
      env: { ...env, BETTER_AUTH_URL: "http://localhost:3101", GOOGLE_CLIENT_ID: "made-up", GOOGLE_CLIENT_SECRET: "made-up" },
    },
  ],
});
