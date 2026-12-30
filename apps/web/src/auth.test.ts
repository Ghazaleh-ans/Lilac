// Runs the real login code on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createAuth } from "./auth.ts";
import { account, cards, decks, session, studyDays, user, verification } from "./db/schema.ts";
import { rtlHtml } from "./email.ts";
import { de } from "./texts/de.ts";
import { en } from "./texts/en.ts";
import { fa } from "./texts/fa.ts";
import { ptBR } from "./texts/pt-br.ts";

process.env.BETTER_AUTH_URL = "http://localhost:3000"; // The links in the emails start with it.
process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_SECRET = "only-for-tests";
const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
const mailbox: { to: string; subject: string; url: string; direction?: string }[] = [];
const send = async (to: string, subject: string, text: string, direction?: string) => mailbox.push({ to, subject, url: text.match(/http\S+/)![0], direction });
const auth = createAuth(db, send);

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

test("emails are in the person's language, or in the one of the device until they choose", async () => {
  const email = "bia@example.com";
  const ask = async (path: string, body: object, headers: Record<string, string>) => {
    const init = { method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3000", ...headers }, body: JSON.stringify(body) };
    assert.equal((await auth.handler(new Request(`http://localhost:3000/api/auth/${path}`, init))).status, 200);
    return mailbox.findLast((m) => m.to === email)!.subject;
  };
  const data = { name: "Bia", email, password: "lilac-petal" };
  assert.equal(await ask("sign-up/email", data, { "accept-language": "de-AT,en;q=0.5" }), de.emails.confirm.subject);
  assert.equal(await ask("request-password-reset", { email }, { "accept-language": "de", cookie: "a=b; language=en" }), en.emails.reset.subject);
  await db.update(user).set({ language: "pt-BR" }).where(eq(user.email, email));
  assert.equal(await ask("request-password-reset", { email }, { "accept-language": "de", cookie: "language=en" }), ptBR.emails.reset.subject);
  assert.equal(mailbox.at(-1)!.direction, "ltr");
  await db.update(user).set({ language: "fa" }).where(eq(user.email, email));
  assert.equal(await ask("request-password-reset", { email }, {}), fa.emails.reset.subject);
  assert.equal(mailbox.at(-1)!.direction, "rtl");
});

test("the HTML of a Persian email goes from right to left, and its link stays whole", () => {
  assert.equal(rtlHtml('<سلام>\n\nhttp://a.b/c?d=1&e="2\n'), '<div dir="rtl">&lt;سلام><br><br><a href="http://a.b/c?d=1&amp;e=&quot;2" dir="ltr">http://a.b/c?d=1&amp;e=&quot;2</a><br></div>');
});

test("only the app itself changes the language, so an unknown one can't get in", async () => {
  await assert.rejects(auth.api.updateUser({ body: { language: "de" } as object, headers: lena }), { statusCode: 400 });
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

test("a new password counts even if the address can't be confirmed, and a new link confirms it", async () => {
  const email = "eli@example.com";
  await signUp(email);
  await auth.api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
  const token = new URL(await open(newestLink(email))).searchParams.get("token")!;
  await db.execute(sql`alter table "user" add constraint broken check (not email_verified) not valid`);
  await auth.api.resetPassword({ body: { newPassword: "new-petal", token } });
  await db.execute(sql`alter table "user" drop constraint broken`);
  assert.equal(await isConfirmed(email), false);

  const eli = cookie((await auth.api.signInEmail({ body: { email, password: "new-petal" }, returnHeaders: true })).headers);
  await auth.api.sendVerificationEmail({ body: { email, callbackURL: "/confirm-email" }, headers: eli });
  await open(newestLink(email));
  assert.equal(await isConfirmed(email), true);
});

test("asking for a reset link gets the same answer with and without an account, also when the email is slow or fails", async () => {
  const ask = (send: Parameters<typeof createAuth>[1], email: string) =>
    createAuth(db, send).api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
  const without = await ask(undefined, "nobody@example.com");
  assert.deepEqual(await ask(() => new Promise(() => {}), "lena@example.com"), without);
  assert.deepEqual(await ask(() => Promise.reject(new Error("The mail server is down")), "lena@example.com"), without);
});

// Goes to Google and comes back with this answer. Only Google's own part is made up.
const useGoogle = async (person: { sub: string; email: string }, answer = "code=ok") => {
  const { headers, response } = await auth.api.signInSocial({ body: { provider: "google", callbackURL: "/" }, returnHeaders: true });
  const state = new URL(response.url!).searchParams.get("state");
  const profile = { name: "Mia", email_verified: true, ...person };
  const idToken = [{ alg: "RS256" }, profile, {}].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  const google = mock.method(globalThis, "fetch", async () => Response.json({ access_token: "token", id_token: idToken }));
  const back = await auth.handler(new Request(`http://localhost:3000/api/auth/callback/google?${answer}&state=${state}`, { headers: cookie(headers) }));
  google.mock.restore();
  return { headers: cookie(back.headers), page: back.headers.get("location"), person: (await auth.api.getSession({ headers: cookie(back.headers) }))?.user };
};
const waysToLogIn = async (email: string) =>
  (await db.select({ way: account.providerId }).from(account).innerJoin(user, eq(user.id, account.userId)).where(eq(user.email, email))).map((a) => a.way).sort();

test("signing up with Google sets the goal to 20, and the next login finds the same account", async () => {
  const mia = { sub: "google-mia", email: "mia@example.com" };
  const first = await useGoogle(mia);
  assert.equal(first.page, "/");
  assert.deepEqual([first.person?.name, first.person?.dailyGoal, first.person?.emailVerified], ["Mia", 20, true]);
  const next = await useGoogle(mia);
  assert.equal(next.page, "/");
  assert.equal(next.person?.id, first.person!.id);
  assert.deepEqual(await waysToLogIn(mia.email), ["google"]);
});

test("Google is added to an account only after its email is confirmed", async () => {
  const eva = { sub: "google-eva", email: "eva@example.com" };
  await signUp(eva.email, { dailyGoal: 40 });
  const refused = await useGoogle(eva);
  assert.deepEqual([refused.page, refused.person], ["/login?error=account_not_linked", undefined]);
  assert.deepEqual(await waysToLogIn(eva.email), ["credential"]);

  await open(newestLink(eva.email));
  const { page, person } = await useGoogle(eva);
  assert.deepEqual([page, person?.email, person?.dailyGoal], ["/", eva.email, 40]);
  assert.deepEqual(await waysToLogIn(eva.email), ["credential", "google"]);
});

test("without the Google keys, a reset link gives an account made with Google a password", async () => {
  const zoe = { sub: "google-zoe", email: "zoe@example.com" };
  const { person } = await useGoogle(zoe);
  process.env.GOOGLE_CLIENT_ID = "";
  const { api } = createAuth(db, send);
  await api.requestPasswordReset({ body: { email: zoe.email, redirectTo: "/reset-password" } });
  const token = new URL(newestLink(zoe.email)).pathname.split("/").at(-1)!;
  await api.resetPassword({ body: { newPassword: "new-petal", token } });
  const { user: found } = await api.signInEmail({ body: { email: zoe.email, password: "new-petal" } });
  assert.equal(found.id, person!.id);
});

test("cancelling at Google, or coming back too late, leads to Log in", async () => {
  const max = { sub: "google-max", email: "nobody@example.com" };
  const cancelled = await useGoogle(max, "error=access_denied");
  assert.deepEqual([cancelled.page, cancelled.person], ["/login?error=access_denied", undefined]);
  assert.match((await open("http://localhost:3000/api/auth/callback/google?code=ok&state=old"))!, /^\/login\?error=/);
  assert.deepEqual(await waysToLogIn(max.email), []);
});

// How many rows each table has about this person.
const rowsOf = async (id: string) => [
  await db.$count(user, eq(user.id, id)),
  await db.$count(session, eq(session.userId, id)),
  await db.$count(account, eq(account.userId, id)),
  await db.$count(verification, eq(verification.value, id)),
  await db.$count(decks, eq(decks.userId, id)),
  await db.$count(cards, inArray(cards.deckId, db.select({ id: decks.id }).from(decks).where(eq(decks.userId, id)))),
  await db.$count(studyDays, eq(studyDays.userId, id)),
];
// Someone with a row in every table and logins on two devices.
const fillAccount = async (email: string) => {
  const { headers, response } = await signUp(email);
  const { id } = response.user;
  const phone = await auth.api.signInEmail({ body: { email, password: "lilac-petal" }, returnHeaders: true });
  await auth.api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
  const [deck] = await db.insert(decks).values({ userId: id, name: "German", color: "purple" }).returning();
  await db.insert(cards).values({ deckId: deck.id, front: "Haus", back: "house" });
  await db.insert(studyDays).values({ userId: id, day: "2027-01-01", cardsRated: 1, goal: 1, streak: 1 });
  return { id, laptop: cookie(headers), phone: cookie(phone.headers) };
};

test("deleting an account needs the password, removes everything about that person and leaves the others alone", async () => {
  const email = "uma@example.com";
  const uma = await fillAccount(email);
  const tom = await fillAccount("tom@example.com");
  const all = [1, 2, 1, 1, 1, 1, 1];
  assert.deepEqual([await rowsOf(uma.id), await rowsOf(tom.id)], [all, all]);

  await assert.rejects(auth.api.deleteUser({ body: { password: "wrong-petal" }, headers: uma.laptop }), { statusCode: 400 });
  await assert.rejects(auth.api.deleteUser({ body: { password: "lilac-petal" } }), { statusCode: 401 });
  // Without a password, even a new login only gets the link by email.
  await auth.api.deleteUser({ body: {}, headers: uma.laptop });
  assert.equal(await db.$count(user, eq(user.id, uma.id)), 1);
  assert.ok(await auth.api.getSession({ headers: uma.phone }));

  await auth.api.deleteUser({ body: { password: "lilac-petal" }, headers: uma.laptop });
  assert.deepEqual([await rowsOf(uma.id), await rowsOf(tom.id)], [[0, 0, 0, 0, 0, 0, 0], all]);
  for (const device of [uma.laptop, uma.phone]) assert.equal(await auth.api.getSession({ headers: device }), null);
  await assert.rejects(auth.api.signInEmail({ body: { email, password: "lilac-petal" } }), { statusCode: 401 });

  const again = (await signUp(email)).response.user.id;
  assert.deepEqual(await rowsOf(again), [1, 1, 1, 0, 0, 0, 0]);
});

test("someone who only uses Google deletes the account with a link, which works only for them and for one hour", async () => {
  const { person, headers } = await useGoogle({ sub: "google-kim", email: "kim@example.com" });
  const ask = async () => {
    await auth.api.deleteUser({ body: {}, headers });
    const link = new URL(newestLink("kim@example.com"));
    assert.equal(link.origin + link.pathname, "http://localhost:3000/profile");
    return link.searchParams.get("delete")!;
  };
  await assert.rejects(auth.api.deleteUser({ body: { password: "lilac-petal" }, headers }), { statusCode: 400 });
  let old = "";
  await anHourAgo(async () => { old = await ask(); });
  await assert.rejects(auth.api.deleteUser({ body: { token: old }, headers }), { statusCode: 404 });
  const token = await ask();
  await assert.rejects(auth.api.deleteUser({ body: { token }, headers: lena }), { statusCode: 404 });
  assert.equal(await db.$count(user, eq(user.id, person!.id)), 1);

  await auth.api.deleteUser({ body: { token: await ask() }, headers });
  assert.deepEqual(await rowsOf(person!.id), [0, 0, 0, 0, 0, 0, 0]);
  assert.equal(await db.$count(user, eq(user.email, "lena@example.com")), 1);
});
