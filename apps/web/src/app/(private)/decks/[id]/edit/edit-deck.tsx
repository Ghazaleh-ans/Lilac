"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SavedCard } from "../../../../../cards";
import { Button, ConfirmDialog, DailyWordsStepper, FormError, TextField, dailyWordsError, deckNameError } from "../../../../../components";
import { useMessages, useTexts } from "../../../../../texts/use-texts";
import { LanguageChoice } from "../../../../language-choice";
import { removeDeck, saveDeck } from "../../../actions";
import { DeckCards } from "./deck-cards";

type Deck = { id: string; name: string; wordsADay: number; cards: SavedCard[] };

export function EditDeck({ id, name, wordsADay, cards }: Deck) {
  const t = useTexts();
  const router = useRouter();
  const [draft, setDraft] = useState({ name, wordsADay });
  const [errors, setErrors] = useMessages<{ name?: string; words?: string; save?: string; delete?: string }>({});
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    const wrong = { name: deckNameError(draft.name, t), words: dailyWordsError(draft.wordsADay, t) };
    setErrors(wrong);
    if (wrong.name || wrong.words) return;
    setSaving(true);
    try {
      await saveDeck(id, draft.name, draft.wordsADay);
      router.push(`/decks/${id}`);
    } catch {
      setErrors({ save: t.editDeck.notSaved });
      setSaving(false);
    }
  }

  async function destroy() {
    setErrors({});
    setDeleting(true);
    try {
      await removeDeck(id);
      setDeleted(true);
    } catch {
      setErrors({ delete: t.editDeck.notDeleted });
      setAsking(false);
      setDeleting(false);
    }
  }

  if (deleted) return <DeckDeleted name={name} cards={cards.length} />;
  return (
    <main className="mx-auto max-w-app px-4 pt-14 pb-8 wide:px-10 wide:pt-19 wide:pb-12">
      <LanguageChoice />
      <div className="mb-1 flex items-center justify-between gap-4 py-3 wide:mb-3">
        <h1 className="font-display text-title-page max-wide:text-[min(40px,11vw)] wide:text-[48px]">{t.deck.edit}</h1>
        <Button type="submit" form="edit-deck" size="md" loading={saving}>{t.done}</Button>
      </div>
      <div className="flex flex-col gap-7 wide:flex-row wide:items-start wide:gap-8">
        <form id="edit-deck" onSubmit={save} noValidate className="flex flex-col gap-7 wide:w-80 wide:shrink-0">
          <FormError>{errors.save}</FormError>
          <TextField label={t.deck.name} value={draft.name} error={errors.name} onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setErrors({}); }} />
          <DailyWordsStepper value={draft.wordsADay} error={errors.words} onValueChange={(words) => { setDraft({ ...draft, wordsADay: words }); setErrors({}); }}>
            {!cards.length && t.editDeck.startsLater}
          </DailyWordsStepper>
          <div className="flex flex-col gap-2.5 border-t border-lavender pt-6">
            <ConfirmDialog
              trigger={<Button kind="danger-outline" disabled={saving}>{t.editDeck.delete}</Button>}
              open={asking}
              onOpenChange={setAsking}
              title={t.editDeck.askDelete(name)}
              keep={t.editDeck.keep}
              confirm={t.editDeck.confirmDelete}
              onConfirm={destroy}
              loading={deleting}
            >
              {t.editDeck.whatGoes(cards.length)}
            </ConfirmDialog>
            <p className="text-small text-muted">{t.editDeck.asksFirst}</p>
            <FormError>{errors.delete}</FormError>
          </div>
        </form>
        <DeckCards deckId={id} cards={cards} />
      </div>
    </main>
  );
}

function DeckDeleted({ name, cards }: { name: string; /** How many it had. */ cards: number }) {
  const t = useTexts();
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus(), []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <div role="status" className="flex max-w-[420px] flex-col gap-4">
        <h1 className="font-display text-title-name">{t.editDeck.deleted}</h1>
        <p className="wrap-anywhere">{t.editDeck.deletedText(name, cards)}</p>
      </div>
      <Button asChild className="mt-2"><Link ref={link} href="/">{t.editDeck.backToDecks}</Link></Button>
    </main>
  );
}
