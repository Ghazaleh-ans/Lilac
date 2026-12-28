// Runs the real login code on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createAuth } from "./auth.ts";
import { user } from "./db/schema.ts";

process.env.BETTER_AUTH_URL = "http://localhost:3000"; // The links in the emails start with it.
const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
const mailbox: { to: string; url: string }[] = [];
const auth = createAuth(db, async (to, _subject, text) => mailbox.push({ to, url: text.match(/http\S+/)![0] }));

const signUp = (email: string, more: { dailyGoal?: number; timeZone?: string } = {}) =>
  auth.api.signUpEmail({ body: { name: "Lena", email, password: "lilac-petal", callbackURL: "/confirm-email", ...more }, returnHeaders: true });
const logIn = async (rememberMe: boolean) => {
  const { headers } = await auth.api.signInEmail({ body: { email: "lena@example.com", password: "lilac-petal", rememberMe }, returnHeaders: true });
  return headers.getSetCookie().find((c) => c.includes("session_token"))!;
};
const cookie = (headers: Headers) => new Headers({ cookie: headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") });
const newestLink = (email: string) => mailbox.findLast((m) => m.to === email)!.url;
// Opens a link from an email, and gives back the page it leads to.
const open = async (url: string) => (await auth.handler(new Request(url))).headers.get("location")!;
const isConfirmed = async (email: string) => (await db.select().from(user).where(eq(user.email, email)))[0].emailVerified;
// Back and not forward in time: the in-memory Postgres would wait an hour before it stops.
const anHourAgo = async (run: () => Promise<unknown>) => {
  mock.timers.enable({ apis: ["Date"], now: Date.now() - 61 * 60 * 1000 });
  await run().finally(() => mock.timers.reset());
};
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

test("the links that confirm an address work, until they expire", async () => {
  const email = "ada@example.com";
  const ada = cookie((await signUp(email)).headers);
  const signUpLink = newestLink(email);
  await anHourAgo(() => auth.api.sendVerificationEmail({ body: { email, callbackURL: "/confirm-email" }, headers: ada }));
  assert.equal(await open(newestLink(email)), "/confirm-email?error=TOKEN_EXPIRED");
  assert.equal(await isConfirmed(email), false);
  assert.equal(await open(signUpLink), "/confirm-email");
  assert.equal(await isConfirmed(email), true);
});

test("a reset link sets the password once, until it expires, confirms the address and ends every login", async () => {
  const email = "ida@example.com";
  const ida = cookie((await signUp(email)).headers);
  const ask = () => auth.api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
  const save = (token: string) => auth.api.resetPassword({ body: { newPassword: "new-petal", token } });
  const expired = "http://localhost:3000/reset-password?error=INVALID_TOKEN";

  await anHourAgo(ask);
  await assert.rejects(save(new URL(newestLink(email)).pathname.split("/").at(-1)!), { statusCode: 400 });
  assert.equal(await open(newestLink(email)), expired);
  assert.ok(await auth.api.getSession({ headers: ida }));
  assert.equal(await isConfirmed(email), false);

  await ask();
  const token = new URL(await open(newestLink(email))).searchParams.get("token")!;
  await save(token);
  assert.equal(await isConfirmed(email), true);
  assert.equal(await auth.api.getSession({ headers: ida }), null);
  await assert.rejects(auth.api.signInEmail({ body: { email, password: "lilac-petal" } }), { statusCode: 401 });
  await auth.api.signInEmail({ body: { email, password: "new-petal" } });
  await assert.rejects(save(token), { statusCode: 400 });
  assert.equal(await open(newestLink(email)), expired);
});

test("asking for a reset link gets the same answer with and without an account, also when the email is slow or fails", async () => {
  const ask = (send: Parameters<typeof createAuth>[1], email: string) =>
    createAuth(db, send).api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
  const without = await ask(undefined, "nobody@example.com");
  assert.deepEqual(await ask(() => new Promise(() => {}), "lena@example.com"), without);
  assert.deepEqual(await ask(() => Promise.reject(new Error("The mail server is down")), "lena@example.com"), without);
});
