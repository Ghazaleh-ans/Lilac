// Builds and starts the real app without a database, and opens the home page.
// It uses the production build because Next.js allows only one dev server at a time.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import next from "next";

test("the app starts without DATABASE_URL and shows the home page", async (t) => {
  const dir = fileURLToPath(new URL("../..", import.meta.url));
  process.env.DATABASE_URL = ""; // Empty and not deleted, or Next.js reads it from .env.
  execFileSync("npm", ["run", "build"], { cwd: dir });
  const app = next({ dir });
  t.after(() => app.close());
  await app.prepare();
  const server = createServer(app.getRequestHandler()).listen(0);
  t.after(() => server.close());
  const response = await fetch(`http://localhost:${(server.address() as AddressInfo).port}/`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<h1[^>]*>Lilac<\/h1>/);
});
