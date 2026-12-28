"use server";

import { refresh } from "next/cache";
import type { DeckColor } from "../../components";
import { requireUser } from "../../current-user";
import { addDeck } from "../../decks";

/** Gives back the new deck's address. */
export async function createDeck(name: string, color: DeckColor) {
  const { id } = await requireUser();
  const deckId = await addDeck(id, { name, color });
  refresh(); // So Home already shows it behind the window.
  return `/decks/${deckId}`;
}
