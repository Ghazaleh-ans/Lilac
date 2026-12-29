import { and, eq, inArray } from "drizzle-orm";
import * as z from "zod";
import { cardProblem, maxLines } from "./csv.ts";
import { db } from "./db/index.ts";
import { cards, decks } from "./db/schema.ts";
import { addDeck, getDeck, type Database } from "./decks.ts";

const text = z.string().trim();
// One letter form (NFC) for the front, so an "ü" written in two ways can't hide a duplicate.
const newCard = z.object({ front: text.normalize("NFC"), back: text, example: text });

export type NewCard = z.input<typeof newCard>;
type DeckChoice = { id: string } | { name: string };
type Added = { id: string; deckId: string } | { errors: { front?: string; form?: string } };
const noDeck = { errors: { form: "We can't find this deck. Choose another one." } };

/** Saves the cards in this order, without the fronts that the deck already has. Undefined when the deck doesn't exist or belongs to someone else. */
function insertCards(userId: string, deck: DeckChoice, newCards: z.output<typeof newCard>[], database: Database) {
  // Together, so cards that fail don't leave an empty new deck behind.
  return database.transaction(async (tx) => {
    const deckId = "id" in deck ? (await getDeck(userId, deck.id, tx))?.id : await addDeck(userId, { name: deck.name, color: "purple" }, tx);
    if (!deckId) return;
    const saved = await tx.insert(cards).values(newCards.map((card) => ({ ...card, example: card.example || null, deckId })))
      .onConflictDoNothing({ target: [cards.deckId, cards.front] }).returning({ id: cards.id });
    return { deckId, saved };
  });
}

/** Adds the card to one of this person's decks, or to a new one with that name. */
export async function addCard(userId: string, deck: DeckChoice, card: NewCard, database: Database = db): Promise<Added> {
  const clean = newCard.parse(card);
  const problem = cardProblem(clean);
  if (problem === "too-long") return { errors: { front: "Use at most 500 characters." } };
  if (problem) return { errors: { form: "Fill in the front and the back first." } };
  const added = await insertCards(userId, deck, [clean], database);
  if (!added) return noDeck;
  const [saved] = added.saved;
  return saved ? { id: saved.id, deckId: added.deckId } : { errors: { front: "This front is already in the deck." } };
}

/** Adds the good cards all together and in this order, and skips the others. Gives back how many were saved. */
export async function importCards(userId: string, deck: DeckChoice, lines: NewCard[], database: Database = db) {
  const good = z.array(newCard).max(maxLines).parse(lines).filter((card) => !cardProblem(card));
  if (!good.length) return { errors: { form: "No line has a card to import." } };
  const added = await insertCards(userId, deck, good, database);
  return added ? { deckId: added.deckId, saved: added.saved.length } : noDeck;
}

/** The fronts of a deck, or none when it doesn't exist or belongs to someone else. */
export async function listFronts(userId: string, deckId: string, database: Database = db) {
  const found = await database.select({ front: cards.front }).from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id)).where(and(eq(decks.id, deckId), eq(decks.userId, userId)));
  return found.map((card) => card.front);
}

/** Deletes nothing when the card doesn't exist or belongs to someone else. */
export async function deleteCard(userId: string, id: string, database: Database = db) {
  const ownDecks = database.select({ id: decks.id }).from(decks).where(eq(decks.userId, userId));
  await database.delete(cards).where(and(eq(cards.id, id), inArray(cards.deckId, ownDecks)));
}
