"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AddedCards, BackLink, Button, CardPreview, FormError, SegmentedControl, SelectField, TextField, deckNameError, type AddedCardsProps } from "../../../../../components";
import { createCard, createCards, removeCard } from "../../../actions";
import { ImportCards } from "./import-cards";

const empty = { front: "", back: "", example: "" };
const sample = { front: "der Termin", back: "the appointment", example: "Ich habe um 10 Uhr einen Termin." };

type AddCardsProps = {
  /** The deck in the page's address. */
  openedFrom: string;
  openedTab: "one" | "csv";
  decks: { value: string; label: string }[];
};

export function AddCards({ openedFrom, openedTab, decks }: AddCardsProps) {
  const [deck, setDeck] = useState(openedFrom); // A deck's id, or "new".
  const [deckName, setDeckName] = useState("");
  const [tab, setTab] = useState<string>(openedTab);
  const [card, setCard] = useState(empty);
  const [errors, setErrors] = useState<{ deckName?: string; front?: string; form?: string }>({});
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [unsure, setUnsure] = useState(false); // A new deck was sent, but its answer got lost.
  const [added, setAdded] = useState<AddedCardsProps["cards"]>([]);
  const [undoing, setUndoing] = useState<string>();
  const front = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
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

  const sayUnsure = () => say({ errors: { form: "We can't tell if your deck was created. Reload the page to check before you try again." } });

  /** Saves to the picked deck, or to a new one. Gives back undefined when that didn't work, and says why. */
  async function save<Saved extends { deckId: string }>(send: (to: { id: string } | { name: string }) => Promise<Saved | { errors: typeof errors }>, what: string): Promise<Saved | undefined> {
    if (isNew && unsure) {
      sayUnsure();
      return;
    }
    const wrong = isNew && deckNameError(deckName);
    if (wrong) {
      say({ errors: { deckName: wrong } });
      nameField.current?.focus(); // A long import table can be scrolled away from it.
      return;
    }
    say({});
    setAdding(true);
    try {
      const result = await send(isNew ? { name: deckName } : { id: deck });
      if ("errors" in result) {
        say(result);
        return;
      }
      if (isNew) {
        setDeck((now) => (now === "new" ? result.deckId : now)); // Keeps a deck picked in the meantime.
        setDeckName("");
      }
      return result;
    } catch {
      // The cards can be saved even when the answer gets lost. A second try finds them, but it would make a second new deck.
      if (isNew) {
        setUnsure(true);
        sayUnsure();
      } else say({ errors: { form: `We can't tell if your ${what} added. Check your connection and try again.` } });
    } finally {
      setAdding(false);
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    const result = await save<{ id: string; deckId: string }>((to) => createCard(to, card), "card was");
    if (!result) return;
    setAdded((cards) => [{ id: result.id, front: card.front.trim(), back: card.back.trim() }, ...cards]);
    setCard((now) => (now === card ? empty : now)); // Keeps what was typed in the meantime.
    say({ note: "Added. It starts as Hard, so you will see it first." });
    front.current?.focus();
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
            <TextField label="Name of the new deck" ref={nameField} form={tab === "one" ? "add-card" : undefined} placeholder="French verbs" value={deckName} readOnly={adding} error={errors.deckName} onChange={(e) => { setDeckName(e.target.value); say({}); }} />
          )}
        </div>
      </div>
      <SegmentedControl
        label="How to add cards"
        value={tab}
        onValueChange={(value) => { setTab(value); say({}); }}
        options={[
          { value: "one", label: "One by one", content: (
            <div className="grid items-start gap-6 wide:grid-cols-2 wide:gap-10">
              <form id="add-card" onSubmit={add} noValidate className="flex min-w-0 flex-col gap-5">
                <TextField label="Front" ref={front} error={errors.front} {...field("front")} />
                <TextField label="Back" {...field("back")} />
                <TextField label="Example sentence (optional)" {...field("example")} />
                <Button type="submit" loading={adding}>Add card</Button>
                <div className="min-h-6">
                  <FormError>{tab === "one" && errors.form}</FormError>
                  <p role="status" className="font-semibold">{note}</p>
                </div>
              </form>
              <div className="flex min-w-0 flex-col gap-4">
                <CardPreview front={card.front || sample.front} back={card.back || sample.back} example={card.example || (card.front ? "" : sample.example)} />
                {added.length > 0 && <AddedCards cards={added} onUndo={undo} undoing={undoing} />}
              </div>
            </div>
          ) },
          { value: "csv", label: "CSV file", content: (
            <div className="flex flex-col gap-5">
              <ImportCards deck={deck} changed={decks} saving={adding} onImport={(lines) => save<{ deckId: string; saved: number }>((to) => createCards(to, lines), "cards were")} />
              <FormError>{tab === "csv" && errors.form}</FormError>
            </div>
          ) },
        ]}
      />
    </main>
  );
}
