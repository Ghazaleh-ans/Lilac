"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AddedCards, BackLink, Button, CardPreview, FormError, SelectField, TextField, deckNameError, type AddedCardsProps } from "../../../../../components";
import { createCard, removeCard } from "../../../actions";

const empty = { front: "", back: "", example: "" };
const sample = { front: "der Termin", back: "the appointment", example: "Ich habe um 10 Uhr einen Termin." };

type AddCardsProps = {
  /** The deck in the page's address. */
  openedFrom: string;
  decks: { value: string; label: string }[];
};

export function AddCards({ openedFrom, decks }: AddCardsProps) {
  const [deck, setDeck] = useState(openedFrom); // A deck's id, or "new".
  const [deckName, setDeckName] = useState("");
  const [card, setCard] = useState(empty);
  const [errors, setErrors] = useState<{ deckName?: string; front?: string; form?: string }>({});
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<AddedCardsProps["cards"]>([]);
  const [undoing, setUndoing] = useState<string>();
  const front = useRef<HTMLInputElement>(null);
  const isNew = deck === "new";

  function say(news: { errors?: typeof errors; note?: string }) {
    setErrors(news.errors ?? {});
    setNote(news.note ?? "");
  }

  const field = (key: keyof typeof card) => ({
    large: true,
    placeholder: sample[key],
    value: card[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => { setCard({ ...card, [key]: e.target.value }); say({}); },
  });

  async function add(event: FormEvent) {
    event.preventDefault();
    const wrong = isNew && deckNameError(deckName);
    if (wrong) return say({ errors: { deckName: wrong } });
    say({});
    setAdding(true);
    try {
      const result = await createCard(isNew ? { name: deckName } : { id: deck }, card);
      if ("errors" in result) return say(result);
      if (isNew) {
        setDeck((now) => (now === "new" ? result.deckId : now)); // Keeps a deck picked in the meantime.
        setDeckName("");
      }
      setAdded((cards) => [{ id: result.id, front: card.front.trim(), back: card.back.trim() }, ...cards]);
      setCard((now) => (now === card ? empty : now)); // Keeps what was typed in the meantime.
      say({ note: "Added. It starts as Hard, so you will see it first." });
      front.current?.focus();
    } catch {
      // The card can be saved even when the answer gets lost. A second try finds the card, but it would make a second new deck.
      say({ errors: { form: isNew
        ? "We can't tell if your deck was created. Reload the page to check before you try again."
        : "We can't tell if your card was added. Check your connection and try again." } });
    } finally {
      setAdding(false);
    }
  }

  async function undo(id: string) {
    say({});
    setUndoing(id);
    try {
      await removeCard(id);
      setAdded((cards) => cards.filter((c) => c.id !== id));
      say({ note: "Removed." });
      front.current?.focus(); // The button that had the focus is gone.
    } catch {
      say({ errors: { form: "We can't tell if your card was removed. Check your connection and try again." } });
    } finally {
      setUndoing(undefined);
    }
  }

  return (
    <main className="mx-auto flex max-w-page flex-col items-stretch gap-5 px-4 pt-2 pb-8 wide:gap-6 wide:px-10 wide:pt-5 wide:pb-12">
      <div><BackLink href={`/decks/${isNew ? openedFrom : deck}`}>Back to deck</BackLink></div>
      <div className="flex flex-col justify-between gap-x-8 gap-y-4 wide:flex-row wide:items-end">
        <h1 className="font-display text-title-page max-wide:text-[40px]">Add cards</h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] items-start gap-3 wide:w-[560px]">
          <SelectField label="Deck" options={[...decks, { value: "new", label: "New deck" }]} value={deck} onValueChange={(value) => { setDeck(value); say({}); }} />
          {isNew && (
            <TextField label="Name of the new deck" form="add-card" placeholder="French verbs" value={deckName} readOnly={adding} error={errors.deckName} onChange={(e) => { setDeckName(e.target.value); say({}); }} />
          )}
        </div>
      </div>
      <div className="grid items-start gap-6 wide:grid-cols-2 wide:gap-10">
        <form id="add-card" onSubmit={add} noValidate className="flex min-w-0 flex-col gap-5">
          <TextField label="Front" ref={front} error={errors.front} {...field("front")} />
          <TextField label="Back" {...field("back")} />
          <TextField label="Example sentence (optional)" {...field("example")} />
          <Button type="submit" loading={adding}>Add card</Button>
          <div className="min-h-6">
            <FormError>{errors.form}</FormError>
            <p role="status" className="font-semibold">{note}</p>
          </div>
        </form>
        <div className="flex min-w-0 flex-col gap-4">
          <CardPreview front={card.front || sample.front} back={card.back || sample.back} example={card.example || (card.front ? "" : sample.example)} />
          {added.length > 0 && <AddedCards cards={added} onUndo={undo} undoing={undoing} />}
        </div>
      </div>
    </main>
  );
}
