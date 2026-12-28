"use server";

import { refresh } from "next/cache";
import type { DeckColor } from "../../components";
import { requireUser } from "../../current-user";
import { addDeck, deleteDeck, updateDeck } from "../../decks";

/** Gives back the new deck's address. */
export async function createDeck(name: string, color: DeckColor) {
  const { id } = await requireUser();
  const deckId = await addDeck(id, { name, color });
  refresh(); // So Home already shows it behind the window.
  return `/decks/${deckId}`;
}

export async function saveDeck(deckId: string, name: string, wordsADay: number) {
  const { id } = await requireUser();
  await updateDeck(id, deckId, { name, wordsADay });
  refresh(); // So going back doesn't show the old settings.
}

/** Doesn't refresh, because the open page would become "Deck not found" instead of "Deck deleted". */
export async function removeDeck(deckId: string) {
  const { id } = await requireUser();
  await deleteDeck(id, deckId);
}
