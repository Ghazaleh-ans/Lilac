"use client";

import Link from "next/link";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { VisuallyHidden } from "radix-ui";
import { Button } from "./button";
import { focusRing } from "./focus";
import { TextField, deckColor, type DeckColor } from "./forms";
import { cardCount, stages, type Stage, type StageCounts } from "./florets";
import { LilacCluster, StagePill, stageName } from "./flowers";

export type DeckCardProps = {
  name: string;
  color: DeckColor;
  href: string;
  /** How many cards are Hard, Tricky, Good and Easy. */
  counts: StageCounts;
  /** Cards ready today. Without it, the card shows only how many there are. */
  ready?: number;
  seed?: number;
};

export function DeckCard({ name, color, href, counts, ready, seed }: DeckCardProps) {
  const all = counts.reduce((a, b) => a + b, 0);
  return (
    <Link href={href} className={`flex min-w-0 items-center gap-4 rounded-2xl p-4 text-on-deep wide:flex-col wide:items-stretch wide:px-6 wide:pt-5 wide:pb-6 ${deckColor[color]} ${focusRing}`}>
      <LilacCluster counts={counts} seed={seed} className="h-[109px] w-[104px] wide:h-[210px] wide:w-full" />
      <div className="min-w-0">
        <h3 className="mb-1.5 font-display text-title-card text-balance wrap-anywhere">{name}</h3>
        <p className="text-small text-on-deep-muted">
          {cardCount(all)}{(!all || ready !== undefined) && <>, <strong className="text-on-deep">{all ? `${ready} ready` : "add some"}</strong></>}
          {all > 0 && <VisuallyHidden.Root>: {stages.map((stage, i) => `${counts[i]} ${stageName[stage]}`).join(", ")}</VisuallyHidden.Root>}
        </p>
      </div>
    </Link>
  );
}

export type DeckPanelProps = Pick<DeckCardProps, "name" | "color" | "counts" | "seed"> & {
  /** The line under the name, such as "No cards yet". */
  children: ReactNode;
  editHref: string;
  /** Shows "Add cards". An empty deck has that button in EmptyDeck. */
  addHref?: string;
};

/** The deck's large blossom and its name, for the deck's own page. */
export function DeckPanel({ name, color, counts, seed, children, editHref, addHref }: DeckPanelProps) {
  return (
    <section data-ground="dark" className={`flex flex-col gap-5 rounded-3xl p-5 text-on-deep wide:w-80 wide:shrink-0 wide:p-7 ${deckColor[color]}`}>
      <LilacCluster counts={counts} seed={seed} shape="page" className="h-[190px] w-full wide:h-[310px]" />
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-title-dialog text-balance wrap-anywhere">{name}</h1>
        <p className="text-on-deep-muted">{children}</p>
      </div>
      <div className="grid auto-cols-fr grid-flow-col gap-2.5">
        <Button asChild kind="outline-on-dark" size="dialog"><Link href={editHref}>Edit deck</Link></Button>
        {addHref && <Button asChild kind="outline-on-dark" size="dialog"><Link href={addHref}>Add cards</Link></Button>}
      </div>
    </section>
  );
}

export type Card = { id: string; front: string; back: string; example?: string; stage: Stage };
type Words = Pick<Card, "front" | "back" | "example">;

export type CardTableProps = {
  cards: Card[];
  /** Language of the fronts and examples, such as "de". */
  lang: string;
  onSave: (id: string, words: Words) => void;
  /** Removes at once. Offer Undo below the table. */
  onDelete: (id: string) => void;
};
export type CardListProps = CardTableProps;

function useRowEdit(onSave: CardTableProps["onSave"]) {
  const [id, setId] = useState<string | null>(null);
  // The card edited last. Its Edit button gets the focus back.
  const [last, setLast] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [draft, setDraft] = useState<Words>({ front: "", back: "" });
  const stop = () => setId(null);
  const save = () => {
    if (!id) return;
    if (!draft.front.trim() || !draft.back.trim()) return setTried(true);
    onSave(id, draft);
    stop();
  };
  return {
    id, last, stop, save,
    start: (c: Card) => { setId(c.id); setLast(c.id); setTried(false); setDraft({ front: c.front, back: c.back, example: c.example }); },
    field: (key: keyof Words) => ({
      value: draft[key] ?? "",
      error: tried && key !== "example" && !draft[key].trim() ? "Fill this in first." : undefined,
      onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [key]: e.target.value }),
      onKeyDown: (e: KeyboardEvent) => {
        // These keys belong to the keyboard while it still composes a word, as in Japanese.
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter") save();
        if (e.key === "Escape") stop();
      },
    }),
  };
}

function RowButtons({ card, edit, onDelete }: { card: Card; edit: ReturnType<typeof useRowEdit>; onDelete: (id: string) => void }) {
  // The keys make React add a new Edit button after an edit, so autoFocus works.
  return edit.id === card.id ? (
    <div key="editing" className="flex flex-wrap gap-1">
      <Button size="sm" onClick={edit.save}>Save</Button>
      <Button kind="text" onClick={edit.stop}>Cancel</Button>
    </div>
  ) : (
    <div key="reading" className="-ml-2.5 flex">
      <Button kind="text" autoFocus={edit.last === card.id} aria-label={`Edit ${card.front}`} onClick={() => edit.start(card)}>Edit</Button>
      <Button kind="text-danger" aria-label={`Delete ${card.front}`} onClick={() => onDelete(card.id)}>Delete</Button>
    </div>
  );
}

const table = "w-full table-fixed border-separate border-spacing-0 overflow-clip rounded-xl border border-lavender bg-surface text-left text-ink";
const head = "px-3 wide:px-4 py-3 text-label text-muted";
const cell = "border-t border-haze px-3 wide:px-4 py-2.5 wrap-anywhere";

export function CardTable({ cards, lang, onSave, onDelete }: CardTableProps) {
  const edit = useRowEdit(onSave);
  return (
    <table className={table}>
      <thead>
        <tr>
          <th scope="col" className={`w-[37%] ${head}`}>Front</th>
          <th scope="col" className={`w-[27%] ${head}`}>Back</th>
          <th scope="col" className={`w-[16%] ${head}`}>Stage</th>
          <th scope="col" className={`w-[20%] ${head}`}><VisuallyHidden.Root>Change</VisuallyHidden.Root></th>
        </tr>
      </thead>
      <tbody>
        {cards.map((c) => {
          const now = edit.id === c.id;
          return (
            <tr key={c.id} className={now ? "align-top" : "align-middle"}>
              <th scope="row" className={`${cell} font-normal`}>
                {now ? (
                  <div className="flex flex-col gap-2.5"><TextField label="Front" lang={lang} autoFocus {...edit.field("front")} /><TextField label="Example" lang={lang} {...edit.field("example")} /></div>
                ) : (
                  <div lang={lang} className="leading-[1.35]"><span className="block text-row-word">{c.front}</span><span className="text-[14px] text-muted">{c.example}</span></div>
                )}
              </th>
              <td className={cell}>{now ? <TextField label="Back" {...edit.field("back")} /> : c.back}</td>
              <td className={cell}><StagePill stage={c.stage} /></td>
              <td className={cell}><RowButtons card={c} edit={edit} onDelete={onDelete} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function CardList({ cards, lang, onSave, onDelete }: CardListProps) {
  const edit = useRowEdit(onSave);
  return (
    <ul className="divide-y divide-haze overflow-hidden rounded-xl border border-lavender bg-surface text-ink">
      {cards.map((c) => (
        <li key={c.id} className="px-4 py-3">
          {edit.id === c.id ? (
            <div className="mb-3 flex flex-col gap-3">
              <TextField label="Front" lang={lang} autoFocus {...edit.field("front")} />
              <TextField label="Back" {...edit.field("back")} />
              <TextField label="Example" lang={lang} {...edit.field("example")} />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 leading-[1.35] wrap-anywhere"><span lang={lang} className="block text-row-word">{c.front}</span>{c.back}</div>
              <StagePill stage={c.stage} />
            </div>
          )}
          <RowButtons card={c} edit={edit} onDelete={onDelete} />
        </li>
      ))}
    </ul>
  );
}

export type AddedCardsProps = {
  /** The newest first. */
  cards: Pick<Card, "id" | "front" | "back">[];
  onUndo: (id: string) => void;
  /** The card that is being removed. */
  undoing?: string;
};

/** The cards from this visit to Add cards. */
export function AddedCards({ cards, onUndo, undoing }: AddedCardsProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2 text-ink">
      <h2 id={id} className="font-bold">Added just now</h2>
      <ul className="divide-y divide-haze overflow-hidden rounded-lg border border-lavender bg-surface">
        {cards.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-1.5 pr-2 pl-4">
            <span className="min-w-0 wrap-anywhere"><strong>{c.front}</strong> {c.back}</span>
            <Button kind="text" className="shrink-0" aria-label={`Undo ${c.front}`} loading={undoing === c.id} onClick={() => onUndo(c.id)}>Undo</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export type ImportTableProps = {
  rows: { front: string; back: string; example?: string; result: keyof typeof results }[];
  onImport: () => void;
  loading?: boolean;
  /** How many cards were saved, once the import is done. */
  imported?: number;
};

const results = { ready: "Ready", "in-deck": "Already in deck", "no-front": "Front is empty", "no-back": "Back is empty", "too-long": "Front is too long" };

export function ImportTable({ rows, onImport, loading, imported }: ImportTableProps) {
  const ready = rows.filter((r) => r.result === "ready").length;
  const skipped = rows.length - ready;
  return (
    <div className="flex flex-col gap-5 text-ink">
      <table className={table}>
        <thead>
          <tr>
            <th scope="col" className={head}>Front</th>
            <th scope="col" className={head}>Back</th>
            <th scope="col" className={`${head} hidden wide:table-cell`}>Example</th>
            <th scope="col" className={head}>Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const bad = r.result !== "ready" && r.result !== "in-deck";
            return (
              <tr key={i} className={bad ? "bg-error-soft" : r.result === "in-deck" ? "bg-skipped text-muted" : ""}>
                <th scope="row" className={`${cell} font-bold`}>{r.front}</th>
                <td className={cell}>{r.back}</td>
                <td className={`${cell} hidden text-muted wide:table-cell`}>{r.example}</td>
                <td className={`${cell} text-small font-semibold ${bad ? "text-error" : ""}`}>{results[r.result]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {imported === undefined && <Button className="max-wide:w-full" loading={loading} disabled={ready === 0} onClick={onImport}>Import {cardCount(ready)}</Button>}
        <p role="status">
          {imported === undefined ? (skipped ? `${cardCount(skipped)} will be skipped.` : "Every line is ready.")
            : `${cardCount(imported)} added. ${imported < ready ? "The rest were already in the deck." : imported === 1 ? "It starts as Hard, so you will see it first." : "They start as Hard, so you will see them first."}`}
        </p>
      </div>
    </div>
  );
}

/** Each button shows only when it has a page to open. */
export type EmptyDeckProps = { addHref?: string; importHref?: string };

export function EmptyDeck({ addHref, importHref }: EmptyDeckProps) {
  return (
    <section className="rounded-3xl bg-blush px-5 py-7 text-ink wide:px-12 wide:py-11">
      <h2 className="font-display text-title-panel max-wide:text-[28px]">This deck is empty</h2>
      <p className="mt-3 max-w-[420px] text-lead text-pretty">Add your first cards, and your status will show up here.</p>
      {(addHref || importHref) && (
        <div className="mt-6 flex flex-wrap gap-2.5">
          {addHref && <Button asChild className="max-wide:w-full"><Link href={addHref}>Add cards</Link></Button>}
          {importHref && <Button asChild kind="outline" size="lg" className="max-wide:w-full"><Link href={importHref}>Import a CSV file</Link></Button>}
        </div>
      )}
    </section>
  );
}
