// Runs the real queries on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { rateCard } from "./cards.ts";
import { reachedLevel } from "./components/level-up.ts";
import { cards, studyDays, user } from "./db/schema.ts";
import { addDeck, deleteDeck, updateDeck } from "./decks.ts";
import { adoptLanguage, updateDailyGoal, updateLanguage, updateName } from "./profile.ts";
import { getHome, levelFor } from "./rewards.ts";

const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });

// March 10, 2027 is a Wednesday.
const noon = (day: number) => new Date(`2027-03-${String(day).padStart(2, "0")}T12:00Z`);

/** A new person with a deck, and what a test does with them. */
async function person(settings: { dailyGoal?: number; timeZone?: string } = {}) {
  const id = crypto.randomUUID();
  await db.insert(user).values({ id, name: "Lena", email: `${id}@example.com`, ...settings });
  const deckId = await addDeck(id, { name: "German", color: "plum" }, db);
  await updateDeck(id, deckId, { name: "German", wordsADay: 200 }, db);
  /** Adds new cards on this day and gives back what rateCard needs. */
  const add = async (count: number, now: Date) =>
    (await db.insert(cards).values(Array.from({ length: count }, () => ({ deckId, front: crypto.randomUUID(), back: "x", createdAt: now }))).returning()).map((c) => ({ id: c.id, lastReviewedOn: c.lastReviewedOn }));
  const rate = async (toRate: { id: string; lastReviewedOn: string | null }[], now: Date, rating: "hard" | "easy" = "easy") => {
    for (const card of toRate) assert.deepEqual(await rateCard(id, card, rating, db, now), { lucky: false });
  };
  const home = (now: Date) => getHome(id, db, now);
  const days = () => db.select({ day: studyDays.day, cardsRated: studyDays.cardsRated, goal: studyDays.goal, streak: studyDays.streak }).from(studyDays).where(eq(studyDays.userId, id)).orderBy(asc(studyDays.day));
  return { id, deckId, add, rate, home, days };
}

test("every row of the levels table", () => {
  for (const [level, needed, total] of [[1, 125, 125], [2, 200, 325], [3, 275, 600], [4, 350, 950], [5, 425, 1375], [6, 500, 1875], [10, 800, 4625], [20, 1550, 16750]]) {
    assert.deepEqual(levelFor(total / 5 - 1), { level, xp: needed - 5, needed });
    assert.deepEqual(levelFor(total / 5), { level: level + 1, xp: 0, needed: needed + 75 });
  }
  assert.deepEqual(levelFor(0), { level: 1, xp: 0, needed: 125 });
});

test("a session reached a level only if the level started during it", () => {
  /** The level that a session celebrates, after the cards rated before it. */
  const celebrated = (session: number, before = 0) => {
    const { level, xp } = levelFor(before + session);
    return reachedLevel(xp, session) ? level : undefined;
  };
  assert.deepEqual([24, 25, 64, 65].map((n) => celebrated(n)), [undefined, 2, 2, 3]);
  assert.equal(celebrated(1, 24), 2);
  assert.equal(celebrated(5, 25), undefined); // The session before it reached level 2.
});

test("a new person has nothing yet", async () => {
  const { home } = await person();
  const { week, decks, ...rest } = await home(noon(10));
  assert.equal(decks.length, 1);
  assert.deepEqual(rest, { today: "2027-03-10", ready: 0, counts: [0, 0, 0, 0], level: 1, xp: 0, needed: 125, done: 0, goal: 0, lucky: 0, streak: 0 });
  assert.deepEqual(week, ["08", "09", "10", "11", "12", "13", "14"].map((day) => ({ day: `2027-03-${day}`, open: 0, lucky: false, today: day === "10" })));
});

test("the goal is lower with fewer cards, follows them during the day, and past days keep theirs", async () => {
  const { deckId, id, add, rate, home, days } = await person({ dailyGoal: 10 });
  const goal = async (now = noon(8)) => {
    const { done, goal } = await home(now);
    return [done, goal];
  };
  const [first, second, ...rest] = await add(4, noon(8));
  assert.deepEqual(await goal(), [0, 4]);
  await rate([first, second], noon(8));
  assert.deepEqual(await goal(), [2, 4]);
  const more = await add(20, noon(8));
  assert.deepEqual(await goal(), [2, 10]);
  await rate([rest[0]], noon(8));
  assert.deepEqual(await days(), [{ day: "2027-03-08", cardsRated: 3, goal: 10, streak: 1 }]);

  await rate(more.slice(0, 1), noon(9));
  await db.update(user).set({ dailyGoal: 20 }).where(eq(user.id, id));
  await rate(more.slice(1, 2), noon(10));
  assert.deepEqual((await days()).map((d) => d.goal), [10, 10, 20]);
  await deleteDeck(id, deckId, db);
  assert.deepEqual(await goal(noon(10)), [1, 1]); // The card from today still counts.
  assert.deepEqual((await home(noon(10))).week.map((d) => d.open), [1, 0, 4, 0, 0, 0, 0]);
});

test("a new goal counts from today, and past days keep theirs", async () => {
  const { id, add, rate, home, days } = await person({ dailyGoal: 20 });
  const all = await add(30, noon(9));
  await rate(all.slice(0, 2), noon(9));
  await rate(all.slice(2, 5), noon(10));
  const goals = async () => (await days()).map((d) => d.goal);
  assert.deepEqual(await goals(), [20, 20]);
  await updateDailyGoal(id, 10, db, noon(10));
  assert.deepEqual(await goals(), [20, 10]);
  await updateDailyGoal(id, 40, db, noon(10));
  assert.deepEqual(await goals(), [20, 28]); // 3 rated today and 25 left.
  assert.equal((await home(noon(10))).goal, 28);
  await updateDailyGoal(id, 10, db, noon(11)); // No row for today yet.
  assert.deepEqual(await goals(), [20, 28]);
  assert.equal((await home(noon(11))).goal, 10);
  await assert.rejects(updateDailyGoal(id, 15, db, noon(10)));
  assert.equal((await home(noon(11))).goal, 10);
});

test("a name is saved without the spaces around it, and an empty or long one is refused", async () => {
  const { id } = await person();
  const other = await person();
  const saved = async (userId = id) => (await db.select({ name: user.name }).from(user).where(eq(user.id, userId)))[0].name;
  await updateName(id, " Lena Maria ", db);
  assert.equal(await saved(), "Lena Maria");
  for (const wrong of ["", "  ", "x".repeat(41)]) await assert.rejects(updateName(id, wrong, db));
  assert.equal(await saved(), "Lena Maria");
  assert.equal(await saved(other.id), "Lena");
});

test("a language is saved, and an unknown one is refused", async () => {
  const { id } = await person();
  const saved = async () => (await db.select({ language: user.language }).from(user).where(eq(user.id, id)))[0].language;
  assert.equal(await saved(), null);
  assert.equal(await adoptLanguage(id, "de", db), "de");
  assert.equal(await saved(), "de");
  await updateLanguage(id, "pt-BR", db);
  assert.equal(await adoptLanguage(id, "de", db), "pt-BR"); // Never over a saved one.
  for (const wrong of ["", "xx", "pt", "DE"]) await assert.rejects(updateLanguage(id, wrong as "de", db));
  assert.equal(await saved(), "pt-BR");
});

test("a new card that didn't fit today can still be rated", async () => {
  const { id, deckId, add, rate, days } = await person();
  const [first, second] = await add(2, noon(10));
  await updateDeck(id, deckId, { name: "German", wordsADay: 1 }, db);
  await rate([first, second], noon(10));
  assert.deepEqual(await days(), [{ day: "2027-03-10", cardsRated: 2, goal: 2, streak: 1 }]);
});

test("each day with a rating adds one to the streak, and a day with cards and no rating ends it", async () => {
  const { add, rate, home, days } = await person();
  const streak = async (day: number) => (await home(noon(day))).streak;
  const [a, b, c, d] = await add(5, noon(1)); // One stays new, so every day has cards.
  await rate([a], noon(1));
  assert.equal(await streak(1), 1);
  await rate([b], noon(2));
  assert.equal(await streak(2), 2);
  assert.equal(await streak(3), 2); // Today isn't over yet.
  assert.equal(await streak(4), 0); // March 3 was missed, also before the next rating.
  await rate([c, d], noon(4));
  assert.equal(await streak(4), 1);
  assert.deepEqual((await days()).map((d) => d.streak), [1, 2, 1]);
});

test("a day without any cards leaves the streak as it is", async () => {
  const { add, rate, home } = await person();
  const streak = async (day: number) => (await home(noon(day))).streak;
  const [card] = await add(1, noon(1));
  await rate([card], noon(1)); // Easy, so it's due on March 6.
  assert.equal(await streak(6), 1);
  assert.equal(await streak(7), 0); // It was due on March 6.
  const [added] = await add(1, noon(5));
  assert.equal(await streak(5), 1); // Added today, so no day was missed.
  assert.equal(await streak(6), 0); // March 5 had this card.
  await rate([added], noon(5));
  assert.equal(await streak(5), 2);
  await rate([{ ...card, lastReviewedOn: "2027-03-01" }], noon(6), "hard");
  assert.equal(await streak(6), 3);
});

test("a card due on the missed day ends the streak, also when it's the one that is rated next", async () => {
  const { add, rate, days } = await person();
  const [card] = await add(1, noon(1));
  await rate([card], noon(1), "hard"); // Due on March 2.
  await rate([{ ...card, lastReviewedOn: "2027-03-01" }], noon(3));
  assert.deepEqual((await days()).map((d) => d.streak), [1, 1]);
});

test("a day ends at midnight in the person's time zone", async () => {
  for (const [timeZone, midnight] of [["America/New_York", "2027-03-11T05:00Z"], ["Asia/Tokyo", "2027-03-10T15:00Z"]]) {
    const { add, rate, home, days } = await person({ timeZone });
    const after = new Date(midnight);
    const before = new Date(after.getTime() - 1);
    const [a, b] = await add(3, before);
    await rate([a], before);
    assert.equal((await home(before)).done, 1);
    assert.equal((await home(after)).done, 0);
    await rate([b], after);
    assert.deepEqual(await days(), [{ day: "2027-03-10", cardsRated: 1, goal: 3, streak: 1 }, { day: "2027-03-11", cardsRated: 1, goal: 2, streak: 2 }]);
    const nextMidnight = after.getTime() + 86_400_000;
    assert.equal((await home(new Date(nextMidnight + 86_400_000 - 1))).streak, 2);
    assert.equal((await home(new Date(nextMidnight + 86_400_000))).streak, 0);
  }
});

test("after a flight west, the streak goes on from the day before and not from the date that comes back", async () => {
  const { id, add, rate, home, days } = await person({ timeZone: "Asia/Tokyo" });
  await rate(await add(1, noon(9)), noon(9));
  const evening = new Date("2027-03-10T16:00Z"); // Already March 11 in Tokyo.
  const [b, c] = await add(2, evening);
  await rate([b], evening);
  await db.update(user).set({ timeZone: "America/New_York" }).where(eq(user.id, id));
  const now = new Date("2027-03-10T18:00Z"); // Still March 10 in New York.
  assert.equal((await home(now)).streak, 1);
  await rate([c], now);
  assert.deepEqual((await days()).map((d) => [d.day, d.streak]), [["2027-03-09", 1], ["2027-03-10", 2], ["2027-03-11", 2]]);
});

test("a lucky flower needs 8 rated cards today, and asking again doesn't add another", async () => {
  const { id, add, rate, home } = await person();
  const ask = (card: { id: string; lastReviewedOn: string | null }, day: number) => rateCard(id, { ...card, askLucky: true }, "good", db, noon(day));
  const flowers = async () => (await db.select({ day: studyDays.day, luckyFlowers: studyDays.luckyFlowers }).from(studyDays).where(eq(studyDays.userId, id)).orderBy(asc(studyDays.day))).map((d) => d.luckyFlowers);
  const all = await add(25, noon(9));
  await rate(all.slice(0, 6), noon(9));
  assert.deepEqual(await ask(all[6], 9), { lucky: false });
  assert.deepEqual(await ask(all[7], 9), { lucky: true });
  assert.equal(await ask(all[7], 9), undefined);
  assert.deepEqual(await ask(all[8], 9), { lucky: false });
  assert.deepEqual(await flowers(), [1]);
  await rate(all.slice(9, 15), noon(9));
  assert.deepEqual(await ask(all[15], 9), { lucky: true }); // The 16th card of the day. That a session asks only once is up to the study page.
  assert.deepEqual(await ask(all[16], 10), { lucky: false }); // Yesterday's cards don't count.
  assert.deepEqual(await flowers(), [2, 0]);
  assert.deepEqual((await home(noon(10))).week.filter((d) => d.lucky).map((d) => d.day), ["2027-03-09"]);
  assert.equal((await home(noon(10))).lucky, 2);
});

// This database runs one transaction at a time. e2e/ratings.spec.ts does the same in a real Postgres.
test("two ratings at the same moment both count, but one card counts once", async () => {
  const { id, add, home, days } = await person();
  const [a, b] = await add(2, noon(10));
  assert.equal((await Promise.all([a, b, b].map((card) => rateCard(id, card, "good", db, noon(10))))).filter(Boolean).length, 2);
  assert.deepEqual(await days(), [{ day: "2027-03-10", cardsRated: 2, goal: 2, streak: 1 }]);
  assert.equal((await home(noon(10))).xp, 10);
});

test("a rating is saved together with its day, or not at all", async () => {
  const { id, add, days } = await person();
  const [card] = await add(1, noon(10));
  await db.execute(`alter table study_days add constraint broken check (user_id <> '${id}')`);
  await assert.rejects(rateCard(id, card, "good", db, noon(10)));
  await db.execute("alter table study_days drop constraint broken");
  assert.equal((await db.select().from(cards).where(eq(cards.id, card.id)))[0].lastReviewedOn, null);
  assert.deepEqual(await days(), []);
});
