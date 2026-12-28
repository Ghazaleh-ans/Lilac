import { and, eq, inArray } from "drizzle-orm";
import * as z from "zod";
import { db } from "./db/index.ts";
import { cards, decks } from "./db/schema.ts";
import { addDeck, getDeck, type Database } from "./decks.ts";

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
