import { and, asc, DrizzleQueryError, eq, getTableColumns, inArray, isNull, lte, or, sql } from "drizzle-orm";
import * as z from "zod";
import { cardProblem, maxLines } from "./csv.ts";
import { db } from "./db/index.ts";
import { cards, decks, stage, user } from "./db/schema.ts";
import { addDeck, getDeck, todayAt, type Database } from "./decks.ts";
import { addLuckyFlower, countRating, getStreak } from "./rewards.ts";
import { nextReview } from "./schedule.ts";
import type { Texts } from "./texts/index.ts";

const text = z.string().trim();
// One letter form (NFC) for the front, so an "ü" written in two ways can't hide a duplicate.
const newCard = z.object({ front: text.normalize("NFC"), back: text, example: text.transform((example) => example || null) });
// The table itself refuses a schedule that can't exist.
const deletedCard = newCard.extend({
  id: z.uuid(), deckId: z.uuid(), example: text.nullable(), stage: z.enum(stage.enumValues),
  intervalDays: z.int(), lastReviewedOn: z.iso.date().nullable(), addedOrder: z.int(), createdAt: z.date(),
});

export type NewCard = z.input<typeof newCard>;
export type SavedCard = typeof cards.$inferSelect;
type DeckChoice = { id: string } | { name: string };
// Which of the texts in cardErrors says what to fix.
type CardError = keyof Texts["cardErrors"];
export type Errors = { front?: CardError; form?: CardError };
type Added = { id: string; deckId: string } | { errors: Errors };

const noDeck: { errors: Errors } = { errors: { form: "noDeck" } };
const taken: Errors = { front: "taken" };
// 23505 is a broken unique rule. The only one that these queries can break is the front's.
const isTaken = (error: unknown) => error instanceof DrizzleQueryError && (error.cause as { code?: string }).code === "23505";

function wrongWords(card: z.output<typeof newCard>): Errors | undefined {
  const problem = cardProblem(card);
  if (problem === "too-long") return { front: "tooLong" };
  if (problem) return { form: "empty" };
}

const inOwnDeck = (userId: string, database: Database) =>
  inArray(cards.deckId, database.select({ id: decks.id }).from(decks).where(eq(decks.userId, userId)));

/** The deck's cards in study order, or none when the deck belongs to someone else. */
export function listCards(userId: string, deckId: string, database: Database = db) {
  return database.select().from(cards).where(and(eq(cards.deckId, deckId), inOwnDeck(userId, database))).orderBy(asc(cards.stage), asc(cards.addedOrder));
}

/** The fronts of a deck, or none when it belongs to someone else. */
export async function listFronts(userId: string, deckId: string, database: Database = db) {
  const found = await database.select({ front: cards.front }).from(cards).where(and(eq(cards.deckId, deckId), inOwnDeck(userId, database)));
  return found.map((card) => card.front);
}

/** Saves the cards in this order, without the fronts that the deck already has. Undefined when the deck doesn't exist or belongs to someone else. */
function insertCards(userId: string, deck: DeckChoice, newCards: z.output<typeof newCard>[], database: Database) {
  // Together, so cards that fail don't leave an empty new deck behind.
  return database.transaction(async (tx) => {
    const deckId = "id" in deck ? (await getDeck(userId, deck.id, tx))?.id : await addDeck(userId, { name: deck.name, color: "purple" }, tx);
    if (!deckId) return;
    const saved = await tx.insert(cards).values(newCards.map((words) => ({ deckId, ...words })))
      .onConflictDoNothing({ target: [cards.deckId, cards.front] }).returning({ id: cards.id });
    return { deckId, saved };
  });
}

/** Adds the card to one of this person's decks, or to a new one with that name. */
export async function addCard(userId: string, deck: DeckChoice, card: NewCard, database: Database = db): Promise<Added> {
  const words = newCard.parse(card);
  const errors = wrongWords(words);
  if (errors) return { errors };
  const added = await insertCards(userId, deck, [words], database);
  if (!added) return noDeck;
  const [saved] = added.saved;
  return saved ? { id: saved.id, deckId: added.deckId } : { errors: taken };
}

/** Adds the good cards all together and in this order, and skips the others. Gives back how many were saved. */
export async function importCards(userId: string, deck: DeckChoice, lines: NewCard[], database: Database = db): Promise<{ deckId: string; saved: number } | { errors: Errors }> {
  const good = z.array(newCard).max(maxLines).parse(lines).filter((card) => !cardProblem(card));
  if (!good.length) return { errors: { form: "noLines" } };
  const added = await insertCards(userId, deck, good, database);
  return added ? { deckId: added.deckId, saved: added.saved.length } : noDeck;
}

/** Changes only what's written on the card, so its stage and next review stay. Gives back what to fix, if anything. */
export async function updateCard(userId: string, id: string, card: NewCard, database: Database = db): Promise<Errors | undefined> {
  const words = newCard.parse(card);
  const errors = wrongWords(words);
  if (errors) return errors;
  try {
    const changed = await database.update(cards).set(words).where(and(eq(cards.id, id), inOwnDeck(userId, database))).returning({ id: cards.id });
    if (!changed.length) return { form: "cardGone" };
  } catch (error) {
    if (isTaken(error)) return taken;
    throw error;
  }
}

/** Gives back the deleted card, for restoreCard. Deletes nothing when it doesn't exist or belongs to someone else. */
export async function deleteCard(userId: string, id: string, database: Database = db): Promise<SavedCard | undefined> {
  const [deleted] = await database.delete(cards).where(and(eq(cards.id, id), inOwnDeck(userId, database))).returning(getTableColumns(cards));
  return deleted;
}

/** Puts a deleted card back as it was. Gives back what's wrong, if anything. */
export async function restoreCard(userId: string, card: z.input<typeof deletedCard>, database: Database = db): Promise<Errors | undefined> {
  const values = deletedCard.parse(card);
  if (!(await getDeck(userId, values.deckId, database))) return { form: "deckGone" };
  try {
    // A second try finds the card already back when the first answer got lost.
    await database.insert(cards).values(values).onConflictDoNothing({ target: cards.id });
  } catch (error) {
    if (isTaken(error)) return taken;
    throw error;
  }
}

/** The deck and its cards that are ready today, in study order, or undefined when it doesn't exist or belongs to someone else. */
export async function getStudyCards(userId: string, deckId: string, database: Database = db, now = new Date()) {
  // Both reads see the same moment, so a rating in another tab can't let in one new card too many.
  return database.transaction(async (tx) => {
    const deck = await getDeck(userId, deckId, tx, now);
    if (!deck) return;
    // Every due card, and then the new ones that fit.
    const ready = tx.select().from(cards)
      .where(and(eq(cards.deckId, deck.id), or(isNull(cards.lastReviewedOn), lte(cards.dueOn, deck.today))))
      .orderBy(sql`${cards.lastReviewedOn} is null`, asc(cards.addedOrder)).limit(deck.ready).as("ready");
    const { id, front, back, example, stage, intervalDays, lastReviewedOn } = ready;
    const inOrder = await tx.select({ id, front, back, example, stage, intervalDays, lastReviewedOn }).from(ready).orderBy(asc(stage), asc(ready.addedOrder));
    return { id: deck.id, name: deck.name, cards: inOrder };
  }, { isolationLevel: "repeatable read" });
}

const stageName = z.enum(stage.enumValues);
const ratedCard = z.object({ id: z.uuid(), lastReviewedOn: z.iso.date().nullable(), askLucky: z.boolean().default(false) });

/**
 * Saves the rating and the next review, and counts it for today. Undefined when it didn't, because the card isn't due, belongs to someone else,
 * or was rated since this person saw it: lastReviewedOn is the one they saw. A new card can always be rated.
 * With askLucky, this rating completes 8 in a row without a Hard, and lucky says if that earned a lucky flower.
 */
export async function rateCard(userId: string, card: z.input<typeof ratedCard>, rating: z.input<typeof stageName>, database: Database = db, now = new Date()) {
  const { id, lastReviewedOn, askLucky } = ratedCard.parse(card);
  const newStage = stageName.parse(rating);
  const today = todayAt(now);
  const asSeen = and(eq(cards.id, id), sql`${cards.lastReviewedOn} is not distinct from ${lastReviewedOn}::date`);
  // Together, so a card is never saved without its XP or its lucky flower.
  return database.transaction(async (tx) => {
    const [due] = await tx
      .select({ stage: cards.stage, intervalDays: cards.intervalDays, lastReviewedOn: cards.lastReviewedOn, today: sql<string>`${today}::text`, dailyGoal: user.dailyGoal })
      .from(cards)
      .innerJoin(decks, eq(decks.id, cards.deckId))
      .innerJoin(user, eq(user.id, decks.userId))
      .where(and(asSeen, eq(user.id, userId), or(isNull(cards.lastReviewedOn), sql`${cards.dueOn} <= ${today}`)))
      // One rating of a person at a time, so each one sees the cards that the others left for today.
      .for("no key update", { of: user });
    if (!due) return;
    const streak = await getStreak(userId, tx, now); // Before the card is saved, because then it isn't due anymore.
    // Asks again if it's as seen, so only one of two ratings at the same moment counts.
    const saved = await tx.update(cards)
      .set({ stage: newStage, intervalDays: nextReview(due, newStage, due.today).intervalDays, lastReviewedOn: due.today })
      .where(asSeen).returning({ id: cards.id });
    if (!saved.length) return;
    await countRating(userId, { today: due.today, dailyGoal: due.dailyGoal, streak }, tx, now);
    return { lucky: askLucky && (await addLuckyFlower(userId, due.today, tx)) };
  });
}
