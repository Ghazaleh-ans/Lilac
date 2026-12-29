"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SavedCard } from "../../../../../cards";
import { Button, ConfirmDialog, DailyWordsStepper, FormError, TextField, dailyWordsError, deckNameError, type StageCounts } from "../../../../../components";
import { removeDeck, saveDeck } from "../../../actions";
import { DeckCards } from "./deck-cards";

type Deck = { id: string; name: string; wordsADay: number; cards: SavedCard[]; counts: StageCounts };

export function EditDeck({ id, name, wordsADay, cards, counts }: Deck) {
  const router = useRouter();
  const [draft, setDraft] = useState({ name, wordsADay });
  const [errors, setErrors] = useState<{ name?: string; words?: string; save?: string; delete?: string }>({});
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    const wrong = { name: deckNameError(draft.name), words: dailyWordsError(draft.wordsADay) };
    setErrors(wrong);
    if (wrong.name || wrong.words) return;
    setSaving(true);
    try {
      await saveDeck(id, draft.name, draft.wordsADay);
      router.push(`/decks/${id}`);
    } catch {
      setErrors({ save: "We can't tell if your changes were saved. Check your connection and try again." });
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
      setErrors({ delete: "We can't tell if your deck was deleted. Check your connection and try again." });
      setAsking(false);
      setDeleting(false);
    }
  }

  if (deleted) return <DeckDeleted name={name} cards={cards.length} />;
  return (
    <main className="mx-auto max-w-app px-4 pt-2 pb-8 wide:px-10 wide:pt-5 wide:pb-12">
      <div className="mb-1 flex items-center justify-between gap-4 py-3 wide:mb-3">
        <h1 className="font-display text-title-page max-wide:text-[40px] wide:text-[48px]">Edit deck</h1>
        <Button type="submit" form="edit-deck" size="md" loading={saving}>Done</Button>
      </div>
      <div className="flex flex-col gap-7 wide:flex-row wide:items-start wide:gap-8">
        <form id="edit-deck" onSubmit={save} noValidate className="flex flex-col gap-7 wide:w-80 wide:shrink-0">
          <FormError>{errors.save}</FormError>
          <TextField label="Deck name" value={draft.name} error={errors.name} onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setErrors({}); }} />
          <DailyWordsStepper value={draft.wordsADay} error={errors.words} onValueChange={(words) => { setDraft({ ...draft, wordsADay: words }); setErrors({}); }}>
            {!cards.length && "This starts once the deck has cards."}
          </DailyWordsStepper>
          <div className="flex flex-col gap-2.5 border-t border-lavender pt-6">
            <ConfirmDialog
              trigger={<Button kind="danger-outline" disabled={saving}>Delete this deck</Button>}
              open={asking}
              onOpenChange={setAsking}
              title={`Delete “${name}”?`}
              keep="Keep deck"
              confirm="Delete deck"
              onConfirm={destroy}
              loading={deleting}
            >
              {cards.length ? `${cards.length === 1 ? "Its card" : `All ${cards.length} cards`} and your progress will be deleted.` : "It has no cards yet."} You can&apos;t undo this.
            </ConfirmDialog>
            <p className="text-small text-muted">You&apos;ll be asked to confirm first.</p>
            <FormError>{errors.delete}</FormError>
          </div>
        </form>
        <DeckCards deckId={id} cards={cards} counts={counts} />
      </div>
    </main>
  );
}

function DeckDeleted({ name, cards }: { name: string; /** How many it had. */ cards: number }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus(), []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <div role="status" className="flex max-w-[420px] flex-col gap-4">
        <h1 className="font-display text-title-name">Deck deleted</h1>
        <p className="wrap-anywhere">“{name}”{cards ? ` and its ${cards === 1 ? "card are" : `${cards} cards are`} gone.` : " is gone."}</p>
      </div>
      <Button asChild className="mt-2"><Link ref={link} href="/">Back to your decks</Link></Button>
    </main>
  );
}
