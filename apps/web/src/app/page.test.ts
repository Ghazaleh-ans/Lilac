// Builds and starts the real app without a database, and opens Home without a login.
// It uses the production build because Next.js allows only one dev server at a time.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import next from "next";

test("the app starts without DATABASE_URL and opens Log in", async (t) => {
  const dir = fileURLToPath(new URL("../..", import.meta.url));
  process.env.DATABASE_URL = ""; // Empty and not deleted, or Next.js reads it from .env.
  execFileSync("npm", ["run", "build"], { cwd: dir });
  process.env.BETTER_AUTH_SECRET = "only-for-this-test-0123456789abcdef"; // After the build, because Docker builds without it.
  const app = next({ dir });
  t.after(() => app.close());
  await app.prepare();
  const server = createServer(app.getRequestHandler()).listen(0);
  t.after(() => server.close());
  const response = await fetch(`http://localhost:${(server.address() as AddressInfo).port}/`);
  assert.equal(response.status, 200);
  assert.equal(new URL(response.url).pathname, "/login");
  assert.match(await response.text(), /<h1[^>]*>Welcome back<\/h1>/);
});
