"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { NewCard, SavedCard } from "../../../../../cards";
import { Button, EditableCards, FormError, Notice, StageFilter, stages, type StageCounts, type StageFilterProps } from "../../../../../components";
import { isolate } from "../../../../../texts/languages";
import { useTexts } from "../../../../../texts/use-texts";
import { removeCard, saveCard, undoRemoveCard } from "../../../actions";

type DeckCardsProps = { deckId: string; cards: SavedCard[] };

export function DeckCards({ deckId, cards }: DeckCardsProps) {
  const t = useTexts();
  const [stage, setStage] = useState<StageFilterProps["value"]>("all");
  const [error, setError] = useState<string>();
  const [deleting, setDeleting] = useState<string>();
  const [deleted, setDeleted] = useState<SavedCard>();
  const [undoing, setUndoing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const counts = stages.map((s) => cards.filter((card) => card.stage === s).length) as StageCounts;
  const shown = cards.filter((card) => stage === "all" || card.stage === stage);

  async function save(id: string, words: NewCard) {
    try {
      return await saveCard(id, words);
    } catch {
      return { form: t.editDeck.cardNotSaved };
    }
  }

  async function remove(id: string) {
    const listed = cards.find((card) => card.id === id);
    setError(undefined);
    setDeleting(id);
    try {
      // The card can already be gone when an earlier answer got lost. The one from the list can still come back.
      setDeleted((await removeCard(id)) ?? listed);
    } catch {
      setError(t.editDeck.cardNotDeleted);
    } finally {
      setDeleting(undefined);
    }
  }

  async function undo(card: SavedCard) {
    setError(undefined);
    setUndoing(true);
    try {
      const wrong = await undoRemoveCard(card);
      if (wrong) return setError(wrong.front ?? wrong.form);
      setDeleted((now) => (now === card ? undefined : now)); // Keeps a card deleted in the meantime.
      heading.current?.focus({ preventScroll: true }); // The button that had the focus is gone.
    } catch {
      setError(t.editDeck.cardNotBack);
    } finally {
      setUndoing(false);
    }
  }

  return (
    <section aria-labelledby="cards" className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="cards" ref={heading} tabIndex={-1} className="font-display text-title-section outline-none">{t.editDeck.cards}</h2>
        <Button asChild kind="second"><Link href={`/decks/${deckId}/add`}>{t.deck.addCards}</Link></Button>
      </div>
      {cards.length > 0 && <StageFilter counts={counts} value={stage} onValueChange={setStage} />}
      {/* shortcut: shows every card at once, add pages when decks get thousands of cards. */}
      {shown.length > 0
        ? <EditableCards cards={shown} lang="" onSave={save} onDelete={remove} deleting={deleting} />
        : <p className="text-muted">{cards.length ? t.editDeck.noneInStage : t.editDeck.noCards}</p>}
      {/* Sticks to the bottom of the screen, so Undo is in reach in a long list. */}
      <div className="sticky bottom-4 flex flex-col gap-2">
        {error && <div className="rounded-md bg-error-soft px-4 py-3"><FormError>{error}</FormError></div>}
        {deleted && (
          <Notice key={deleted.id} action={<Button kind="text" autoFocus loading={undoing} onClick={() => undo(deleted)}>{t.undo}</Button>}>
            {t.editDeck.cardDeleted(isolate(deleted.front))}
          </Notice>
        )}
      </div>
    </section>
  );
}
