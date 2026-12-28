// Builds and starts the real app without a database, and opens Home without a login.
// It uses the production build because Next.js allows only one dev server at a time.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import next from "next";

test("the app starts without DATABASE_URL, opens Log in and limits logins", async (t) => {
  const dir = fileURLToPath(new URL("../..", import.meta.url));
  process.env.DATABASE_URL = ""; // Empty and not deleted, or Next.js reads it from .env.
  process.env.CLIENT_IP_HEADER = "";
  execFileSync("npm", ["run", "build"], { cwd: dir });
  process.env.BETTER_AUTH_SECRET = "only-for-this-test-0123456789abcdef"; // After the build, because Docker builds without it.
  const app = next({ dir });
  t.after(() => app.close());
  await app.prepare();
  const server = createServer(app.getRequestHandler()).listen(0);
  t.after(() => server.close());
  const url = `http://localhost:${(server.address() as AddressInfo).port}`;
  process.env.BETTER_AUTH_URL = url; // Logins from another address are refused.
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.equal(new URL(response.url).pathname, "/login");
  assert.match(await response.text(), /<h1[^>]*>Welcome back<\/h1>/);

  // The login limit holds when each try claims another address. The wrong email is refused before the database is needed.
  const statuses = [];
  for (const n of [1, 2, 3, 4]) {
    const headers = { "content-type": "application/json", origin: url, "x-forwarded-for": `10.0.0.${n}` };
    statuses.push((await fetch(`${url}/api/auth/sign-in/email`, { method: "POST", headers, body: JSON.stringify({ email: "x", password: "x" }) })).status);
  }
  assert.deepEqual(statuses, [400, 400, 400, 429]);

  // Better Auth stops other requests after 100 in 10 seconds, but never a logout.
  const logOut = async () => (await fetch(`${url}/api/auth/sign-out`, { method: "POST", headers: { origin: url } })).status;
  assert.deepEqual(new Set(await Promise.all(Array.from({ length: 101 }, logOut))), new Set([200]));
});
