// Runs the real queries on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { cards, user } from "./db/schema.ts";
import { addDeck, getDeck, listDecks } from "./decks.ts";

const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
await db.insert(user).values(["lena", "max"].map((id) => ({ id, name: id, email: `${id}@example.com` })));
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
  assert.deepEqual(await listDecks("lena", db), [
    { id: french, name: "French", color: "plum", counts: [0, 0, 0, 0] },
    { id: german, name: "German", color: "berry", counts: [1, 0, 1, 2] },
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
