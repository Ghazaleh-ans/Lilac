// Runs the real login code on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createAuth } from "./auth.ts";
import { user } from "./db/schema.ts";

const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
const auth = createAuth(db);

const signUp = (email: string, more: { dailyGoal?: number; timeZone?: string } = {}) =>
  auth.api.signUpEmail({ body: { name: "Lena", email, password: "lilac-petal", ...more }, returnHeaders: true });
const logIn = async (rememberMe: boolean) => {
  const { headers } = await auth.api.signInEmail({ body: { email: "lena@example.com", password: "lilac-petal", rememberMe }, returnHeaders: true });
  return headers.getSetCookie().find((c) => c.includes("session_token"))!;
};
const cookie = (headers: Headers) => new Headers({ cookie: headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") });
const saved = async () => (await db.select().from(user)).map((u) => [u.email, u.dailyGoal, u.timeZone]);

const { headers } = await signUp("lena@example.com", { dailyGoal: 40 });
const lena = cookie(headers);

test("sign-up saves the daily goal", async () => {
  assert.deepEqual(await saved(), [["lena@example.com", 40, "UTC"]]);
});

test("a changed time zone is saved, and a wrong one is rejected", async () => {
  await auth.api.updateUser({ body: { timeZone: "Asia/Tokyo" }, headers: lena });
  for (const timeZone of ["Mars/Olympus", "+05:30", "EST", "Etc/GMT+0", "europe/paris", ""]) {
    await assert.rejects(signUp("max@example.com", { timeZone }), { statusCode: 400 });
    await assert.rejects(auth.api.updateUser({ body: { timeZone }, headers: lena }), { statusCode: 400 });
  }
  assert.deepEqual(await saved(), [["lena@example.com", 40, "Asia/Tokyo"]]);
});

test("a daily goal other than 10, 20 or 40 is rejected", async () => {
  await assert.rejects(signUp("max@example.com", { dailyGoal: 30 }), { statusCode: 400 });
  await assert.rejects(auth.api.updateUser({ body: { dailyGoal: 0 }, headers: lena }), { statusCode: 400 });
  assert.deepEqual(await saved(), [["lena@example.com", 40, "Asia/Tokyo"]]);
});

test("a sign-up that fails halfway leaves the email free", async () => {
  await db.execute(sql`alter table account add constraint broken check (false) not valid`);
  await assert.rejects(signUp("max@example.com"));
  await db.execute(sql`alter table account drop constraint broken`);
  await signUp("max@example.com");
});

test('the login lasts a year with "Keep me logged in", and until the browser closes without it', async () => {
  assert.match(await logIn(true), /Max-Age=31536000/);
  assert.doesNotMatch(await logIn(false), /Max-Age|Expires/i);
});

test("a logout fails if the database can't delete the login, and works on the next try", async () => {
  const { headers } = await signUp("noa@example.com");
  const noa = cookie(headers);
  await db.execute(sql`alter table session rename to broken`);
  await assert.rejects(auth.api.signOut({ headers: noa }));
  await db.execute(sql`alter table broken rename to session`);
  assert.ok(await auth.api.getSession({ headers: noa }));
  await auth.api.signOut({ headers: noa });
  assert.equal(await auth.api.getSession({ headers: noa }), null);
});
