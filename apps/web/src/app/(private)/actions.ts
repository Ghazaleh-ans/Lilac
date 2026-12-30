"use server";

import { refresh } from "next/cache";
import type { DeckColor, Stage } from "../../components";
import { addCard, deleteCard, importCards, listFronts, rateCard, restoreCard, updateCard, type Errors, type NewCard, type SavedCard } from "../../cards";
import { getTexts } from "../../current-language";
import { requireUser } from "../../current-user";
import { addDeck, deleteDeck, updateDeck } from "../../decks";
import { updateDailyGoal, updateName } from "../../profile";
import { getHome } from "../../rewards";

/** Says in the person's language what to fix on a card. */
async function inWords(errors: Errors) {
  const { cardErrors } = await getTexts();
  return { front: errors.front && cardErrors[errors.front], form: errors.form && cardErrors[errors.form] };
}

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
  if ("errors" in added) return { errors: await inWords(added.errors) };
  refresh(); // So the deck list has a new deck, and going back shows the new number of cards.
  return added;
}

/** So Import a CSV can say which lines are already in the deck. */
export async function getFronts(deckId: string) {
  const { id } = await requireUser();
  return listFronts(id, deckId);
}

export async function createCards(deck: { id: string } | { name: string }, lines: NewCard[]) {
  const { id } = await requireUser();
  const imported = await importCards(id, deck, lines);
  if ("errors" in imported) return { errors: await inWords(imported.errors) };
  refresh(); // As for one card.
  return imported;
}

export async function saveCard(cardId: string, card: NewCard) {
  const { id } = await requireUser();
  const errors = await updateCard(id, cardId, card);
  if (errors) return inWords(errors);
  refresh();
}

/** Gives back the deleted card, for undoRemoveCard. */
export async function removeCard(cardId: string) {
  const { id } = await requireUser();
  const deleted = await deleteCard(id, cardId);
  refresh();
  return deleted;
}

export async function undoRemoveCard(card: SavedCard) {
  const { id } = await requireUser();
  const errors = await restoreCard(id, card);
  if (errors) return inWords(errors);
  refresh();
}

/** Says if the rating earned a lucky flower, or undefined when it doesn't count: the card was rated since lastReviewedOn, or is gone. */
export async function saveRating(cardId: string, lastReviewedOn: string | null, rating: Stage, askLucky: boolean) {
  const { id } = await requireUser();
  const counted = await rateCard(id, { id: cardId, lastReviewedOn, askLucky }, rating);
  refresh(); // So going back shows the new numbers on the deck's page.
  return counted;
}

/** The numbers of Home, for the end of a session. */
export async function getProgress() {
  const { id } = await requireUser();
  return getHome(id);
}

export async function saveName(name: string) {
  const { id } = await requireUser();
  await updateName(id, name);
  refresh();
}

export async function saveDailyGoal(goal: number) {
  const { id } = await requireUser();
  await updateDailyGoal(id, goal);
  refresh();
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
