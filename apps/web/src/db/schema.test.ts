// Runs the real migrations on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { cards, decks, studyDays, user } from "./schema.ts";

const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../../drizzle", import.meta.url)) });
await db.insert(user).values({ id: "lena", name: "Lena", email: "lena@example.com" });
const [deck] = await db.insert(decks).values({ userId: "lena", name: "German", color: "purple" }).returning();
const deckId = deck.id;
await db.insert(cards).values(["neu", "hart", "gut"].map((front) => ({ deckId, front, back: "x" })));

const breaks = (constraint: string, query: PromiseLike<unknown>) =>
  assert.rejects(async () => await query, (e: { cause?: { constraint?: string } }) => e.cause?.constraint === constraint);

test("defaults follow the rules", async () => {
  const [lena] = await db.select().from(user);
  assert.deepEqual([lena.dailyGoal, lena.timeZone, lena.language, deck.wordsADay], [20, "UTC", null, 25]);
  const added = await db.select().from(cards).orderBy(asc(cards.addedOrder));
  assert.deepEqual(added.map((c) => [c.front, c.stage, c.dueOn]), [["neu", "hard", null], ["hart", "hard", null], ["gut", "hard", null]]);
});

test("due date follows the rating, and Hard sorts first", async () => {
  const lastReviewedOn = "2027-01-31";
  await db.update(cards).set({ stage: "good", intervalDays: 6, lastReviewedOn }).where(eq(cards.front, "gut"));
  await db.update(cards).set({ stage: "hard", intervalDays: 6, lastReviewedOn }).where(eq(cards.front, "hart"));
  const reviewed = await db.select().from(cards).where(eq(cards.lastReviewedOn, lastReviewedOn)).orderBy(asc(cards.stage));
  assert.deepEqual(reviewed.map((c) => [c.front, c.dueOn]), [["hart", "2027-02-01"], ["gut", "2027-02-06"]]);
});

test("bad values are rejected", async () => {
  await breaks("cards_deck_id_front_unique", db.insert(cards).values({ deckId, front: "neu", back: "y" }));
  await db.insert(cards).values({ deckId, front: "كتابي", back: "x" }); // With the Arabic letters.
  await breaks("cards_deck_id_front_unique", db.insert(cards).values({ deckId, front: "کتابی", back: "x" }));
  await breaks("cards_front_check", db.insert(cards).values({ deckId, front: "neu ", back: "y" }));
  await breaks("cards_front_check", db.insert(cards).values({ deckId, front: "über".normalize("NFD"), back: "y" }));
  await breaks("cards_back_check", db.insert(cards).values({ deckId, front: "leer", back: " " }));
  // Every character that trim() removes, such as a no-break space.
  const blanks = Array.from({ length: 0x10000 }, (_, i) => String.fromCharCode(i)).filter((c) => !c.trim());
  for (const blank of blanks) {
    await breaks("cards_front_check", db.insert(cards).values({ deckId, front: `neu${blank}`, back: "y" }));
    await breaks("cards_front_check", db.insert(cards).values({ deckId, front: `${blank}neu`, back: "y" }));
    await breaks("cards_back_check", db.insert(cards).values({ deckId, front: "leer", back: blank }));
    await breaks("decks_name_check", db.insert(decks).values({ userId: "lena", name: blank, color: "plum" }));
  }
  await breaks("cards_schedule_check", db.update(cards).set({ stage: "easy" }).where(eq(cards.front, "neu")));
  await breaks("cards_schedule_check", db.update(cards).set({ intervalDays: 181 }).where(eq(cards.front, "gut")));
  await breaks("decks_name_check", db.insert(decks).values({ userId: "lena", name: " ", color: "plum" }));
  await breaks("decks_words_a_day_check", db.update(decks).set({ wordsADay: 201 }));
  await breaks("user_daily_goal_check", db.update(user).set({ dailyGoal: 15 }));
  await breaks("user_language_check", db.update(user).set({ language: "xx" as "de" }));
  // Postgres knows these, but JavaScript throws or reads them the other way round.
  for (const timeZone of ["+05:30", "Mars5", "Mars/Base5", "UTC+2", "Etc/GMT+99"]) {
    await breaks("user_time_zone_check", db.update(user).set({ timeZone }));
  }
  await assert.rejects(async () => await db.update(user).set({ timeZone: "Mars/Base" }), (e: { cause?: { code?: string } }) => e.cause?.code === "22023");
});

test("time zones that a browser reports are accepted", async () => {
  for (const timeZone of ["Europe/Berlin", "America/Port-au-Prince", "America/Argentina/Buenos_Aires", "Etc/GMT+12", "Etc/GMT-14", "UTC"]) {
    await db.update(user).set({ timeZone });
  }
});

test("deleting a deck deletes its cards and keeps the rewards", async () => {
  await db.insert(studyDays).values({ userId: "lena", day: "2027-01-31", cardsRated: 2, goal: 20, streak: 1 });
  await db.delete(decks);
  assert.equal(await db.$count(cards), 0);
  assert.equal(await db.$count(studyDays), 1);
});
