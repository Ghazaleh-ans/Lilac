import { and, desc, eq, getTableColumns, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as z from "zod";
import type { StageCounts } from "./components/florets.ts";
import { db } from "./db/index.ts";
import { cards, decks, stage } from "./db/schema.ts";

// The tests use these functions with their own database.
export type Database = PgDatabase<PgQueryResultHKT>;

// The table itself refuses an empty name and one over 60 characters.
const newDeck = z.object({ name: z.string().trim(), color: z.enum(decks.color.enumValues) });

export async function addDeck(userId: string, deck: z.input<typeof newDeck>, database: Database = db) {
  const [{ id }] = await database.insert(decks).values({ ...newDeck.parse(deck), userId }).returning({ id: decks.id });
  return id;
}

/** How many of a deck's cards are Hard, Tricky, Good and Easy. */
const inStages = stage.enumValues.map((s) => sql`count(*) filter (where ${cards.stage} = ${s})`);
const counts = sql<StageCounts>`array[${sql.join(inStages, sql`, `)}]::int[]`;

/** This person's decks, the newest first, each with its number of Hard, Tricky, Good and Easy cards. */
export function listDecks(userId: string, database: Database = db) {
  return database
    .select({ id: decks.id, name: decks.name, color: decks.color, counts })
    .from(decks)
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(eq(decks.userId, userId))
    .groupBy(decks.id)
    .orderBy(desc(decks.createdAt));
}

/** The deck with its counts, or undefined when it doesn't exist or belongs to someone else. */
export async function getDeck(userId: string, id: string, database: Database = db) {
  if (!z.uuid().safeParse(id).success) return; // Postgres raises an error for anything else.
  const [deck] = await database
    .select({ ...getTableColumns(decks), counts })
    .from(decks)
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(and(eq(decks.id, id), eq(decks.userId, userId)))
    .groupBy(decks.id);
  return deck;
}
