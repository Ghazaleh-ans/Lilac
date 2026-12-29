import { and, count, desc, eq, getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as z from "zod";
import type { StageCounts } from "./components/florets.ts";
import { db } from "./db/index.ts";
import { cards, decks, stage, user } from "./db/schema.ts";

// The tests use these functions with their own database.
export type Database = PgDatabase<PgQueryResultHKT>;

// The table itself refuses an empty name, one over 60 characters, and words a day outside 1 to 200.
const name = z.string().trim();
const newDeck = z.object({ name, color: z.enum(decks.color.enumValues) });
const deckSettings = z.object({ name, wordsADay: z.number() });

const ownDeck = (userId: string, id: string) => and(eq(decks.id, id), eq(decks.userId, userId));

export async function addDeck(userId: string, deck: z.input<typeof newDeck>, database: Database = db) {
  const [{ id }] = await database.insert(decks).values({ ...newDeck.parse(deck), userId }).returning({ id: decks.id });
  return id;
}

/** How many of a deck's cards are Hard, Tricky, Good and Easy. */
const inStages = stage.enumValues.map((s) => sql`count(*) filter (where ${cards.stage} = ${s})`);
const counts = sql<StageCounts>`array[${sql.join(inStages, sql`, `)}]::int[]`;

/** The date at this moment in the user's time zone. Needs a join with user. */
export const todayAt = (now: Date) => sql`timezone(${user.timeZone}, ${now.toISOString()}::timestamptz)::date`;

/** A deck's cards for today. Needs a join with user. */
function cardsForToday(now: Date) {
  const today = todayAt(now);
  // Counts the id, because an empty deck still has one row, without a card.
  const cardsWith = (what: SQL) => sql<number>`count(${cards.id}) filter (where ${what})::int`;
  const practiced = cardsWith(sql`${cards.lastReviewedOn} = ${today}`);
  const due = cardsWith(sql`${cards.dueOn} <= ${today}`);
  const unseen = cardsWith(sql`${cards.lastReviewedOn} is null`);
  // The new cards that fit.
  const newToday = sql`least(${unseen}, greatest(0, ${decks.wordsADay} - ${practiced} - ${due}))`;
  const dueInStages = stage.enumValues.map((s) => cardsWith(sql`${cards.dueOn} <= ${today} and ${cards.stage} = ${s}`));
  const nextDays = [1, 2, 3, 4, 5, 6].map((days) => cardsWith(sql`${cards.dueOn} = ${today} + ${days}::int`));
  return {
    today: sql<string>`${today}::text`,
    practiced,
    /** Still to do today: every due card, and the new ones that fit. */
    ready: sql<number>`${due} + ${newToday}`,
    /** How many of the ready cards are Hard, Tricky, Good and Easy. The table keeps every new card Hard. */
    readyCounts: sql<StageCounts>`array[${sql.join(dueInStages.map((n, i) => (stage.enumValues[i] === "hard" ? sql`${n} + ${newToday}` : n)), sql`, `)}]`,
    /** Reviews on each of the six days after today. */
    nextReviews: sql<number[]>`array[${sql.join(nextDays, sql`, `)}]`,
  };
}

/** This person's decks, the newest first, each with its cards ready today and its number of Hard, Tricky, Good and Easy cards. */
export function listDecks(userId: string, database: Database = db, now = new Date()) {
  const { ready, readyCounts } = cardsForToday(now);
  return database
    .select({ id: decks.id, name: decks.name, color: decks.color, counts, ready, readyCounts })
    .from(decks)
    .innerJoin(user, eq(user.id, decks.userId))
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(eq(decks.userId, userId))
    .groupBy(decks.id, user.id)
    .orderBy(desc(decks.createdAt));
}

/** The cards ready today in all these decks together, and how many of them are Hard, Tricky, Good and Easy. */
export function readyInAll(list: { ready: number; readyCounts: StageCounts }[]) {
  const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
  return { ready: sum(list.map((d) => d.ready)), counts: stage.enumValues.map((_, i) => sum(list.map((d) => d.readyCounts[i]))) as StageCounts };
}

/** The deck with its cards for today and its number of cards, in all and in each stage, or undefined when it doesn't exist or belongs to someone else. */
export async function getDeck(userId: string, id: string, database: Database = db, now = new Date()) {
  if (!z.uuid().safeParse(id).success) return; // Postgres raises an error for anything else.
  const [deck] = await database
    .select({ ...getTableColumns(decks), cards: count(cards.id), counts, ...cardsForToday(now) })
    .from(decks)
    .innerJoin(user, eq(user.id, decks.userId))
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(ownDeck(userId, id))
    .groupBy(decks.id, user.id);
  return deck;
}

/** Changes nothing when the deck doesn't exist or belongs to someone else. */
export async function updateDeck(userId: string, id: string, settings: z.input<typeof deckSettings>, database: Database = db) {
  await database.update(decks).set(deckSettings.parse(settings)).where(ownDeck(userId, id));
}

/** Its cards go with it. Deletes nothing when the deck doesn't exist or belongs to someone else. */
export async function deleteDeck(userId: string, id: string, database: Database = db) {
  await database.delete(decks).where(ownDeck(userId, id));
}
