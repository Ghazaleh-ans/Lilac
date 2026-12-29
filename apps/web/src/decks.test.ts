// Runs the real queries on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { cards, studyDays, user } from "./db/schema.ts";
import { addDeck, deleteDeck, getDeck, listDecks, readyInAll, updateDeck } from "./decks.ts";

const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
await db.insert(user).values(["lena", "max", "ines"].map((id) => ({ id, name: id, email: `${id}@example.com` })));
const german = await addDeck("lena", { name: " German ", color: "berry" }, db);

test("a deck belongs to its user, and nobody else can read it", async () => {
  const deck = await getDeck("lena", german, db);
  assert.deepEqual([deck?.name, deck?.color, deck?.wordsADay], ["German", "berry", 25]);
  assert.equal(await getDeck("max", german, db), undefined);
  assert.deepEqual(await listDecks("max", db), []);
});

test("an address without a deck finds nothing", async () => {
  assert.equal(await getDeck("lena", crypto.randomUUID(), db), undefined);
  assert.equal(await getDeck("lena", "german", db), undefined);
});

test("the newest deck comes first, with its cards counted by stage", async () => {
  const french = await addDeck("lena", { name: "French", color: "plum" }, db);
  const reviewed = { deckId: german, back: "x", intervalDays: 5, lastReviewedOn: "2027-01-31" };
  await db.insert(cards).values([
    { deckId: german, front: "neu", back: "x" },
    { ...reviewed, front: "gut", stage: "good" },
    { ...reviewed, front: "leicht", stage: "easy" },
    { ...reviewed, front: "einfach", stage: "easy" },
  ]);
  assert.deepEqual(await listDecks("lena", db, new Date("2027-01-31T12:00Z")), [
    { id: french, name: "French", color: "plum", counts: [0, 0, 0, 0], ready: 0, readyCounts: [0, 0, 0, 0] },
    { id: german, name: "German", color: "berry", counts: [1, 0, 1, 2], ready: 1, readyCounts: [1, 0, 0, 0] },
  ]);
  assert.deepEqual((await getDeck("lena", german, db))?.counts, [1, 0, 1, 2]);
  assert.deepEqual((await getDeck("lena", french, db))?.counts, [0, 0, 0, 0]);
});

test("a wrong name or color is refused", async () => {
  const before = await listDecks("lena", db);
  await assert.rejects(addDeck("lena", { name: " ", color: "plum" }, db));
  await assert.rejects(addDeck("lena", { name: "a".repeat(61), color: "plum" }, db));
  await assert.rejects(addDeck("lena", { name: "Dutch", color: "green" as "plum" }, db));
  assert.deepEqual(await listDecks("lena", db), before);
  await addDeck("lena", { name: "🌸".repeat(60), color: "plum" }, db);
});

test("a deck's name and words a day can change, from 1 to 200", async () => {
  const settings = async () => {
    const deck = await getDeck("lena", german, db);
    return [deck?.name, deck?.wordsADay];
  };
  await updateDeck("lena", german, { name: " Deutsch ", wordsADay: 200 }, db);
  assert.deepEqual(await settings(), ["Deutsch", 200]);
  await updateDeck("lena", german, { name: "Deutsch", wordsADay: 1 }, db);
  for (const wordsADay of [0, 201, -5, 2.5, NaN, "30" as unknown as number]) {
    await assert.rejects(updateDeck("lena", german, { name: "Wrong", wordsADay }, db));
  }
  for (const name of ["", " ", "a".repeat(61)]) await assert.rejects(updateDeck("lena", german, { name, wordsADay: 30 }, db));
  assert.deepEqual(await settings(), ["Deutsch", 1]);
});

test("nobody can change or delete another person's deck", async () => {
  const before = await getDeck("lena", german, db);
  await updateDeck("max", german, { name: "Mine", wordsADay: 5 }, db);
  await deleteDeck("max", german, db);
  assert.deepEqual(await getDeck("lena", german, db), before);
});

test("deleting a deck deletes only its own cards, and the rewards stay", async () => {
  const other = await addDeck("lena", { name: "Italian", color: "plum" }, db);
  await db.insert(cards).values({ deckId: other, front: "ciao", back: "x" });
  await db.insert(studyDays).values({ userId: "lena", day: "2027-01-31", cardsRated: 8, goal: 20, luckyFlowers: 1, streak: 3 });
  const rewards = await db.select().from(studyDays);
  assert.equal((await getDeck("lena", german, db))?.cards, 4);
  await deleteDeck("lena", german, db);
  assert.equal(await getDeck("lena", german, db), undefined);
  assert.deepEqual((await db.select().from(cards)).map((card) => card.front), ["ciao"]);
  assert.deepEqual(await db.select().from(studyDays), rewards);
});

const noon = new Date("2027-03-10T12:00Z");
/** Ines's deck for one test, with this many new cards and with cards last reviewed on a day, due some days later. */
async function deckWith({ unseen = 0, reviewed = [] as [count: number, lastReviewedOn: string, intervalDays: number][] }) {
  const id = await addDeck("ines", { name: "Italian", color: "plum" }, db);
  const rows = [
    ...Array.from({ length: unseen }, () => ({})),
    ...reviewed.flatMap(([count, lastReviewedOn, intervalDays]) => Array.from({ length: count }, () => ({ stage: "good" as const, lastReviewedOn, intervalDays }))),
  ];
  if (rows.length) await db.insert(cards).values(rows.map((row, i) => ({ ...row, deckId: id, front: `${i}`, back: "x" })));
  return id;
}
const today = async (id: string, now = noon) => {
  const deck = await getDeck("ines", id, db, now);
  assert.equal((await listDecks("ines", db, now)).find((d) => d.id === id)?.ready, deck?.ready); // Home says the same.
  return deck && { practiced: deck.practiced, ready: deck.ready };
};

test("new cards fill the places that reviews leave free", async () => {
  for (const [due, ready] of [[0, 25], [18, 25], [25, 25], [40, 40]]) {
    assert.deepEqual(await today(await deckWith({ unseen: 60, reviewed: [[due, "2027-03-08", 2]] })), { practiced: 0, ready });
  }
  assert.deepEqual(await today(await deckWith({ unseen: 3 })), { practiced: 0, ready: 3 });
  assert.deepEqual(await today(await deckWith({})), { practiced: 0, ready: 0 });
});

test("cards practiced today count, and late cards are still due", async () => {
  assert.deepEqual(await today(await deckWith({ unseen: 60, reviewed: [[7, "2027-03-10", 2], [4, "2027-03-08", 2], [2, "2027-01-01", 5]] })), { practiced: 7, ready: 18 });
  assert.deepEqual(await today(await deckWith({ unseen: 60, reviewed: [[10, "2027-03-10", 2], [30, "2027-03-09", 1]] })), { practiced: 10, ready: 30 });
  assert.deepEqual(await today(await deckWith({ unseen: 60, reviewed: [[25, "2027-03-10", 2]] })), { practiced: 25, ready: 0 });
});

test("other words a day change today's cards at once, but due cards stay", async () => {
  const id = await deckWith({ unseen: 60, reviewed: [[7, "2027-03-10", 2], [10, "2027-03-08", 2]] });
  for (const [wordsADay, ready] of [[30, 23], [17, 10], [1, 10]]) {
    await updateDeck("ines", id, { name: "Italian", wordsADay }, db);
    assert.deepEqual(await today(id), { practiced: 7, ready });
  }
});

test("Home adds up the ready cards of all decks, in all and in each stage", async () => {
  await db.insert(user).values({ id: "noor", name: "Noor", email: "noor@example.com" });
  const home = async () => readyInAll(await listDecks("noor", db, noon));
  assert.deepEqual(await home(), { ready: 0, counts: [0, 0, 0, 0] });
  const [german, french] = [await addDeck("noor", { name: "German", color: "plum" }, db), await addDeck("noor", { name: "French", color: "plum" }, db)];
  await addDeck("noor", { name: "Empty", color: "plum" }, db);
  await updateDeck("noor", german, { name: "German", wordsADay: 6 }, db);
  const due = { deckId: german, back: "x", intervalDays: 2, lastReviewedOn: "2027-03-08" };
  await db.insert(cards).values([
    { ...due, front: "hard", stage: "hard" },
    { ...due, front: "tricky", stage: "tricky" },
    { ...due, front: "good", stage: "good" },
    { ...due, front: "practiced", stage: "hard", lastReviewedOn: "2027-03-10" },
    { ...due, front: "not due", stage: "easy", intervalDays: 9 },
    ...["a", "b", "c"].map((front) => ({ deckId: german, front, back: "x" })), // One is practiced and three are due, so two fit.
    { ...due, deckId: french, front: "good", stage: "good" },
    { ...due, deckId: french, front: "easy", stage: "easy" },
    { deckId: french, front: "new", back: "x" },
  ]);
  // By name, because decks made in the same millisecond have no fixed order.
  assert.deepEqual(Object.fromEntries((await listDecks("noor", db, noon)).map((d) => [d.name, [d.ready, d.readyCounts]])), {
    Empty: [0, [0, 0, 0, 0]],
    French: [3, [1, 0, 1, 1]],
    German: [5, [3, 1, 1, 0]],
  });
  assert.deepEqual(await home(), { ready: 8, counts: [4, 1, 2, 1] });
});

test("the six days after today show only their own reviews", async () => {
  const id = await deckWith({ unseen: 60, reviewed: [[5, "2027-03-01", 3], [2, "2027-03-10", 1], [1, "2027-03-09", 2], [4, "2027-03-10", 6], [9, "2027-03-10", 7]] });
  assert.deepEqual((await getDeck("ines", id, db, noon))?.nextReviews, [3, 0, 0, 0, 0, 4]);
});

test("a new day starts at midnight in the user's time zone", async () => {
  const id = await deckWith({ reviewed: [[1, "2027-03-10", 1]] });
  const done = { practiced: 1, ready: 0 };
  const dueAgain = { practiced: 0, ready: 1 };
  // The end of March 10, behind UTC and ahead of it.
  for (const [timeZone, midnight] of [["America/New_York", "2027-03-11T05:00Z"], ["Asia/Tokyo", "2027-03-10T15:00Z"]]) {
    await db.update(user).set({ timeZone }).where(eq(user.id, "ines"));
    assert.deepEqual(await today(id, new Date(Date.parse(midnight) - 1)), done);
    assert.deepEqual(await today(id, new Date(midnight)), dueAgain);
    assert.equal((await getDeck("ines", id, db, new Date(midnight)))?.today, "2027-03-11");
  }
});
