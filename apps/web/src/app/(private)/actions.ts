"use server";

import { refresh } from "next/cache";
import type { DeckColor } from "../../components";
import { addCard, deleteCard, type NewCard } from "../../cards";
import { requireUser } from "../../current-user";
import { addDeck } from "../../decks";

/** Gives back the new deck's address. */
export async function createDeck(name: string, color: DeckColor) {
  const { id } = await requireUser();
  const deckId = await addDeck(id, { name, color });
  refresh(); // So Home already shows it behind the window.
  return `/decks/${deckId}`;
}

export async function createCard(deck: { id: string } | { name: string }, card: NewCard) {
  const { id } = await requireUser();
  const added = await addCard(id, deck, card);
  if (!("errors" in added)) refresh(); // So the deck list has a new deck, and going back shows the new number of cards.
  return added;
}

export async function removeCard(cardId: string) {
  const { id } = await requireUser();
  await deleteCard(id, cardId);
  refresh();
}
