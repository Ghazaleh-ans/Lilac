import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import * as z from "zod";
import { db } from "./db/index.ts";
import { cards, decks, stage, user } from "./db/schema.ts";
import { addDeck, getDeck, todayAt, type Database } from "./decks.ts";
import { nextReview } from "./schedule.ts";

const text = z.string().trim();
// One letter form (NFC) for the front, so an "ü" written in two ways can't hide a duplicate.
const newCard = z.object({ front: text.normalize("NFC"), back: text, example: text });

export type NewCard = z.input<typeof newCard>;
type Added = { id: string; deckId: string } | { errors: { front?: string; form?: string } };

/** Adds the card to one of this person's decks, or to a new one with that name. */
export async function addCard(userId: string, deck: { id: string } | { name: string }, card: NewCard, database: Database = db): Promise<Added> {
  const { front, back, example } = newCard.parse(card);
  if (!front || !back) return { errors: { form: "Fill in the front and the back first." } };
  // Whole characters, as the database counts them. An emoji has a .length of 2 or more.
  if ([...front].length > 500) return { errors: { front: "Use at most 500 characters." } };
  // Together, so a card that fails doesn't leave an empty new deck behind.
  return database.transaction(async (tx) => {
    const deckId = "id" in deck ? (await getDeck(userId, deck.id, tx))?.id : await addDeck(userId, { name: deck.name, color: "purple" }, tx);
    if (!deckId) return { errors: { form: "We can't find this deck. Choose another one." } };
    const [added] = await tx.insert(cards).values({ deckId, front, back, example: example || null })
      .onConflictDoNothing({ target: [cards.deckId, cards.front] }).returning({ id: cards.id, deckId: cards.deckId });
    return added ?? { errors: { front: "This front is already in the deck." } };
  });
}

/** Deletes nothing when the card doesn't exist or belongs to someone else. */
export async function deleteCard(userId: string, id: string, database: Database = db) {
  const ownDecks = database.select({ id: decks.id }).from(decks).where(eq(decks.userId, userId));
  await database.delete(cards).where(and(eq(cards.id, id), inArray(cards.deckId, ownDecks)));
}

/** The deck and its cards that are ready today, in study order, or undefined when it doesn't exist or belongs to someone else. */
export async function getStudyCards(userId: string, deckId: string, database: Database = db, now = new Date()) {
  const deck = await getDeck(userId, deckId, database, now);
  if (!deck) return;
  // Every due card, and then the new ones that fit.
  const ready = database.select().from(cards)
    .where(and(eq(cards.deckId, deck.id), or(isNull(cards.lastReviewedOn), lte(cards.dueOn, deck.today))))
    .orderBy(sql`${cards.lastReviewedOn} is null`, asc(cards.addedOrder)).limit(deck.ready).as("ready");
  const { id, front, back, example, stage, intervalDays, lastReviewedOn } = ready;
  const inOrder = await database.select({ id, front, back, example, stage, intervalDays, lastReviewedOn }).from(ready).orderBy(asc(stage), asc(ready.addedOrder));
  return { id: deck.id, name: deck.name, cards: inOrder };
}

const stageName = z.enum(stage.enumValues);
const ratedCard = z.object({ id: z.uuid(), lastReviewedOn: z.iso.date().nullable() });

/**
 * Saves the rating and the next review, and says if it did. It doesn't when the card isn't due, belongs to someone else,
 * or was rated since this person saw it: lastReviewedOn is the one they saw. A new card can always be rated.
 */
export async function rateCard(userId: string, card: z.input<typeof ratedCard>, rating: z.input<typeof stageName>, database: Database = db, now = new Date()) {
  const { id, lastReviewedOn } = ratedCard.parse(card);
  const newStage = stageName.parse(rating);
  const today = todayAt(now);
  const asSeen = and(eq(cards.id, id), sql`${cards.lastReviewedOn} is not distinct from ${lastReviewedOn}::date`);
  const [due] = await database
    .select({ stage: cards.stage, intervalDays: cards.intervalDays, lastReviewedOn: cards.lastReviewedOn, today: sql<string>`${today}::text` })
    .from(cards)
    .innerJoin(decks, eq(decks.id, cards.deckId))
    .innerJoin(user, eq(user.id, decks.userId))
    .where(and(asSeen, eq(user.id, userId), or(isNull(cards.lastReviewedOn), sql`${cards.dueOn} <= ${today}`)));
  if (!due) return false;
  // Asks again if it's as seen, so only one of two ratings at the same moment counts.
  const saved = await database.update(cards)
    .set({ stage: newStage, intervalDays: nextReview(due, newStage, due.today).intervalDays, lastReviewedOn: due.today })
    .where(asSeen).returning({ id: cards.id });
  return saved.length > 0;
}
