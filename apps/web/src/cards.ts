import { and, asc, DrizzleQueryError, eq, getTableColumns, inArray } from "drizzle-orm";
import * as z from "zod";
import { cardProblem, maxLines } from "./csv.ts";
import { db } from "./db/index.ts";
import { cards, decks, stage } from "./db/schema.ts";
import { addDeck, getDeck, type Database } from "./decks.ts";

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
type Errors = { front?: string; form?: string };
type Added = { id: string; deckId: string } | { errors: Errors };

const noDeck = { errors: { form: "We can't find this deck. Choose another one." } };
const taken: Errors = { front: "This front is already in the deck." };
// 23505 is a broken unique rule. The only one that these queries can break is the front's.
const isTaken = (error: unknown) => error instanceof DrizzleQueryError && (error.cause as { code?: string }).code === "23505";

function wrongWords(card: z.output<typeof newCard>): Errors | undefined {
  const problem = cardProblem(card);
  if (problem === "too-long") return { front: "Use at most 500 characters." };
  if (problem) return { form: "Fill in the front and the back first." };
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
export async function importCards(userId: string, deck: DeckChoice, lines: NewCard[], database: Database = db) {
  const good = z.array(newCard).max(maxLines).parse(lines).filter((card) => !cardProblem(card));
  if (!good.length) return { errors: { form: "No line has a card to import." } };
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
    if (!changed.length) return { form: "We can't find this card anymore." };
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
  if (!(await getDeck(userId, values.deckId, database))) return { form: "We can't find this deck anymore." };
  try {
    // A second try finds the card already back when the first answer got lost.
    await database.insert(cards).values(values).onConflictDoNothing({ target: cards.id });
  } catch (error) {
    if (isTaken(error)) return taken;
    throw error;
  }
}
