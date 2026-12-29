// XP, levels, the daily goal and the streak, by "Rewards" in docs/rules/lilac-rules.md.
import { and, desc, eq, exists, gte, isNull, lt, lte, or, sql } from "drizzle-orm";
import { dailyPetals } from "./components/florets.ts";
import { db } from "./db/index.ts";
import { cards, decks, studyDays, user } from "./db/schema.ts";
import { listDecks, readyInAll, todayAt, type Database } from "./decks.ts";
import { luckyRun } from "./lucky-flower.ts";

/** The level, the XP since it started, and the XP needed to leave it. */
export function levelFor(cardsRated: number) {
  let level = 1;
  let xp = cardsRated * 5;
  let needed = 125;
  while (xp >= needed) {
    xp -= needed;
    needed += 75;
    level++;
  }
  return { level, xp, needed };
}

/** The days in a row until now, or 0 when a day with cards passed without a rating. */
export async function getStreak(userId: string, database: Database = db, now = new Date()) {
  const today = todayAt(now);
  const addedOn = sql`timezone(${user.timeZone}, ${cards.createdAt})::date`;
  // shortcut: cards deleted after a missed day can't be seen here, so the streak goes on. Save the days with cards if that matters.
  const cardsBeforeToday = database.select({ id: cards.id }).from(cards).innerJoin(decks, eq(decks.id, cards.deckId))
    .where(and(eq(decks.userId, user.id), or(lt(cards.dueOn, today), and(isNull(cards.lastReviewedOn), lt(addedOn, today)))));
  const [last] = await database
    .select({ streak: sql<number>`case when ${studyDays.day} < ${today} - 1 and ${exists(cardsBeforeToday)} then 0 else ${studyDays.streak} end` })
    .from(studyDays)
    .innerJoin(user, eq(user.id, studyDays.userId))
    // Not after today, because a flight west can bring back a date.
    .where(and(eq(user.id, userId), lte(studyDays.day, today)))
    .orderBy(desc(studyDays.day))
    .limit(1);
  return last?.streak ?? 0;
}

/** Counts one rating for today, after its card is saved. The streak is the one from before that. */
export async function countRating(userId: string, rating: { today: string; dailyGoal: number; streak: number }, database: Database, now: Date) {
  const { today, dailyGoal, streak } = rating;
  const { ready } = readyInAll(await listDecks(userId, database, now));
  await database.insert(studyDays)
    .values({ userId, day: today, cardsRated: 1, goal: Math.min(dailyGoal, 1 + ready), streak: streak + 1 })
    .onConflictDoUpdate({
      target: [studyDays.userId, studyDays.day],
      set: { cardsRated: sql`${studyDays.cardsRated} + 1`, goal: sql`least(${dailyGoal}::int, ${studyDays.cardsRated} + 1 + ${ready}::int)` },
    });
}

/** Adds a lucky flower to today and says if it did. It doesn't with fewer than 8 rated cards for each one, so asking again can't add more. */
export async function addLuckyFlower(userId: string, today: string, database: Database) {
  const added = await database.update(studyDays)
    .set({ luckyFlowers: sql`${studyDays.luckyFlowers} + 1` })
    .where(and(eq(studyDays.userId, userId), eq(studyDays.day, today), gte(studyDays.cardsRated, sql`${luckyRun}::int * (${studyDays.luckyFlowers} + 1)`)))
    .returning({ day: studyDays.day });
  return added.length > 0;
}

/** This person's decks, the cards that are ready in all of them, today's date, and the rewards. */
export function getHome(userId: string, database: Database = db, now = new Date()) {
  // All reads see the same moment, so a rating in another tab can't count as done and still ready.
  return database.transaction(async (tx) => {
    const ownDecks = await listDecks(userId, tx, now);
    const { ready, counts } = readyInAll(ownDecks);
    const [{ today, dailyGoal, cardsRated, lucky }] = await tx
      .select({ today: sql<string>`${todayAt(now)}::text`, dailyGoal: user.dailyGoal, cardsRated: sql<number>`coalesce(sum(${studyDays.cardsRated}), 0)::int`, lucky: sql<number>`coalesce(sum(${studyDays.luckyFlowers}), 0)::int` })
      .from(user)
      .leftJoin(studyDays, eq(studyDays.userId, user.id))
      .where(eq(user.id, userId))
      .groupBy(user.id);
    const sinceMonday = (new Date(today).getUTCDay() + 6) % 7;
    const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(today) + (i - sinceMonday) * 86_400_000));
    const studied = await tx.select().from(studyDays).where(and(eq(studyDays.userId, userId), gte(studyDays.day, dates[0].toISOString().slice(0, 10))));
    const done = studied.find((d) => d.day === today)?.cardsRated ?? 0;
    // Cards rated today also count when their deck was deleted since.
    const goal = Math.min(dailyGoal, done + ready);
    const week = dates.map((date) => {
      const day = date.toISOString().slice(0, 10);
      const saved = studied.find((d) => d.day === day);
      const open = day === today ? dailyPetals(done, goal) : saved ? dailyPetals(saved.cardsRated, saved.goal) : 0;
      return { day: date.toLocaleDateString("en", { weekday: "long", timeZone: "UTC" }), open, lucky: !!saved?.luckyFlowers, today: day === today };
    });
    return { today, decks: ownDecks, ready, counts, ...levelFor(cardsRated), done, goal, week, lucky, streak: await getStreak(userId, tx, now) };
  }, { isolationLevel: "repeatable read" });
}
