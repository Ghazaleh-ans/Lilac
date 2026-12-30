"use client";

import Link from "next/link";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { VisuallyHidden } from "radix-ui";
import type { Texts } from "../texts";
import { useTexts } from "../texts/use-texts";
import { Button } from "./button";
import { focusRing } from "./focus";
import { FormError, TextField, deckColor, type DeckColor } from "./forms";
import { stages, type Stage, type StageCounts } from "./florets";
import { LilacCluster, StagePill } from "./flowers";

export type DeckCardProps = {
  name: string;
  color: DeckColor;
  href: string;
  /** How many cards are Hard, Tricky, Good and Easy. */
  counts: StageCounts;
  /** Cards ready today. */
  ready: number;
  seed?: number;
};

export function DeckCard({ name, color, href, counts, ready, seed }: DeckCardProps) {
  const t = useTexts();
  const all = counts.reduce((a, b) => a + b, 0);
  return (
    <Link href={href} className={`flex min-w-0 items-center gap-4 rounded-2xl p-4 text-on-deep wide:flex-col wide:items-stretch wide:px-6 wide:pt-5 wide:pb-6 ${deckColor[color]} ${focusRing}`}>
      <LilacCluster counts={counts} seed={seed} className="h-[109px] w-[104px] wide:h-[210px] wide:w-full" />
      <div className="min-w-0">
        <h3 className="mb-1.5 font-display text-title-card text-balance wrap-anywhere"><bdi>{name}</bdi></h3>
        <p className="text-small text-on-deep-muted">
          {t.cards(all)}{t.comma}<strong className="text-on-deep">{all ? t.home.readyInDeck(ready) : t.home.addSome}</strong>
          {all > 0 && <VisuallyHidden.Root>: {stages.map((stage, i) => `${t.num(counts[i])} ${t.stages[stage]}`).join(t.comma)}</VisuallyHidden.Root>}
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
  /** Shows "Study 18 cards". Leave it out when no cards are ready. */
  study?: { href: string; cards: number };
};

/** The deck's large blossom and its name, for the deck's own page. */
export function DeckPanel({ name, color, counts, seed, children, editHref, addHref, study }: DeckPanelProps) {
  const t = useTexts();
  return (
    <section data-ground="dark" className={`flex flex-col gap-5 rounded-3xl p-5 text-on-deep wide:w-80 wide:shrink-0 wide:p-7 ${deckColor[color]}`}>
      <LilacCluster counts={counts} seed={seed} shape="page" className="h-[190px] w-full wide:h-[310px]" />
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-title-dialog text-balance wrap-anywhere"><bdi>{name}</bdi></h1>
        <p className="text-on-deep-muted">{children}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        {study && <Button asChild><Link href={study.href}>{t.deck.study(study.cards)}</Link></Button>}
        <div className="grid auto-cols-fr grid-flow-col gap-2.5">
          <Button asChild kind="outline-on-dark" size="dialog"><Link href={editHref}>{t.deck.edit}</Link></Button>
          {addHref && <Button asChild kind="outline-on-dark" size="dialog"><Link href={addHref}>{t.deck.addCards}</Link></Button>}
        </div>
      </div>
    </section>
  );
}

export type Card = { id: string; front: string; back: string; example?: string | null; stage: Stage };
type Words = { front: string; back: string; example: string };
type WordErrors = { front?: string; back?: string; form?: string };

export type EditableCardsProps = {
  cards: Card[];
  /** Language of the fronts and examples, such as "de". */
  lang: string;
  /** Gives back what to fix. Without it, the row closes. */
  onSave: (id: string, words: Words) => Promise<WordErrors | undefined>;
  /** Removes at once. Offer Undo below the table. */
  onDelete: (id: string) => void;
  /** The card that is being deleted. */
  deleting?: string;
};

function useRowEdit(onSave: EditableCardsProps["onSave"]) {
  const t = useTexts();
  const [id, setId] = useState<string | null>(null);
  // The card edited last. Its Edit button gets the focus back.
  const [last, setLast] = useState<string | null>(null);
  const [errors, setErrors] = useState<WordErrors>({});
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Words>({ front: "", back: "", example: "" });
  const stop = () => setId(null);
  const save = async () => {
    if (!id) return;
    const empty = (words: string) => (words.trim() ? undefined : t.editDeck.fillIn);
    const missing = { front: empty(draft.front), back: empty(draft.back) };
    if (missing.front || missing.back) return setErrors(missing);
    setSaving(true);
    const wrong = await onSave(id, draft);
    setSaving(false);
    if (wrong) setErrors(wrong);
    else stop();
  };
  return {
    id, last, stop, save, saving, formError: errors.form,
    // So the Edit button takes the focus only once, and not again when a filter brings its row back.
    focused: () => setLast(null),
    start: (c: Card) => { setId(c.id); setLast(c.id); setErrors({}); setDraft({ front: c.front, back: c.back, example: c.example ?? "" }); },
    field: (key: keyof Words) => ({
      value: draft[key],
      error: key === "example" ? undefined : errors[key],
      readOnly: saving,
      onChange: (e: { target: { value: string } }) => { setDraft({ ...draft, [key]: e.target.value }); setErrors({}); },
      onKeyDown: (e: KeyboardEvent) => {
        // These keys belong to the keyboard while it still composes a word, as in Japanese.
        if (e.nativeEvent.isComposing || saving) return;
        if (e.key === "Enter") save();
        if (e.key === "Escape") stop();
      },
    }),
  };
}

type RowsProps = Pick<EditableCardsProps, "cards" | "lang" | "onDelete" | "deleting"> & { edit: ReturnType<typeof useRowEdit> };

function RowButtons({ card, edit, onDelete, deleting }: { card: Card } & Pick<RowsProps, "edit" | "onDelete" | "deleting">) {
  const t = useTexts();
  // The keys make React add a new Edit button after an edit, so autoFocus works.
  return edit.id === card.id ? (
    <div key="editing" className="flex flex-wrap gap-1">
      <Button size="sm" loading={edit.saving} onClick={edit.save}>{t.save}</Button>
      <Button kind="text" disabled={edit.saving} onClick={edit.stop}>{t.cancel}</Button>
    </div>
  ) : (
    <div key="reading" className="-ms-2.5 flex flex-wrap">
      <Button kind="text" autoFocus={edit.last === card.id} aria-label={t.editDeck.editCard(card.front)} disabled={edit.saving} onFocus={edit.focused} onClick={() => edit.start(card)}>{t.edit}</Button>
      <Button kind="text-danger" aria-label={t.editDeck.deleteCard(card.front)} loading={deleting === card.id} onClick={() => onDelete(card.id)}>{t.delete}</Button>
    </div>
  );
}

const table = "w-full table-fixed border-separate border-spacing-0 overflow-clip rounded-xl border border-lavender bg-surface text-ink";
// text-start here and not on the table, because browsers center a <th> that only inherits it.
const head = "text-start px-3 wide:px-4 py-3 text-label text-muted";
const cell = "text-start border-t border-haze px-3 wide:px-4 py-2.5 wrap-anywhere";

/** A table where there is room for one, and a list where there isn't. They share the row being edited. */
export function EditableCards({ onSave, ...props }: EditableCardsProps) {
  const edit = useRowEdit(onSave);
  return (
    <div className="@container">
      <div className="@max-[700px]:hidden"><CardTable {...props} edit={edit} /></div>
      <div className="@min-[700px]:hidden"><CardList {...props} edit={edit} /></div>
    </div>
  );
}

function CardTable({ cards, lang, edit, ...buttons }: RowsProps) {
  const t = useTexts();
  return (
    <table className={table}>
      <thead>
        <tr>
          <th scope="col" className={`w-[37%] ${head}`}>{t.front}</th>
          <th scope="col" className={`w-[27%] ${head}`}>{t.back}</th>
          <th scope="col" className={`w-[16%] ${head}`}>{t.stage}</th>
          <th scope="col" className={`w-[20%] ${head}`}><VisuallyHidden.Root>{t.editDeck.change}</VisuallyHidden.Root></th>
        </tr>
      </thead>
      <tbody>
        {cards.map((c) => {
          const now = edit.id === c.id;
          return (
            <tr key={c.id} className={now ? "align-top" : "align-middle"}>
              <th scope="row" className={`${cell} font-normal`}>
                {now ? (
                  <div className="flex flex-col gap-2.5"><TextField label={t.front} lang={lang} autoFocus {...edit.field("front")} /><TextField label={t.example} lang={lang} {...edit.field("example")} /><FormError>{edit.formError}</FormError></div>
                ) : (
                  <div lang={lang} className="leading-[1.35]"><span className="block text-row-word"><bdi>{c.front}</bdi></span><bdi className="text-[14px] text-muted">{c.example}</bdi></div>
                )}
              </th>
              <td className={cell}>{now ? <TextField label={t.back} {...edit.field("back")} /> : <bdi>{c.back}</bdi>}</td>
              <td className={cell}><StagePill stage={c.stage} /></td>
              <td className={cell}><RowButtons card={c} edit={edit} {...buttons} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CardList({ cards, lang, edit, ...buttons }: RowsProps) {
  const t = useTexts();
  return (
    <ul className="divide-y divide-haze overflow-hidden rounded-xl border border-lavender bg-surface text-ink">
      {cards.map((c) => (
        <li key={c.id} className="px-4 py-3">
          {edit.id === c.id ? (
            <div className="mb-3 flex flex-col gap-3">
              <TextField label={t.front} lang={lang} autoFocus {...edit.field("front")} />
              <TextField label={t.back} {...edit.field("back")} />
              <TextField label={t.example} lang={lang} {...edit.field("example")} />
              <FormError>{edit.formError}</FormError>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 leading-[1.35] wrap-anywhere"><span lang={lang} className="block text-row-word"><bdi>{c.front}</bdi></span><bdi>{c.back}</bdi>{c.example && <span lang={lang} className="block text-[14px] text-muted"><bdi>{c.example}</bdi></span>}</div>
              <StagePill stage={c.stage} />
            </div>
          )}
          <RowButtons card={c} edit={edit} {...buttons} />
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
  const t = useTexts();
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2 text-ink">
      <h2 id={id} className="font-bold">{t.addCards.addedNow}</h2>
      <ul className="divide-y divide-haze overflow-hidden rounded-lg border border-lavender bg-surface">
        {cards.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-1.5 ps-4 pe-2">
            <span className="min-w-0 wrap-anywhere"><strong><bdi>{c.front}</bdi></strong> <bdi>{c.back}</bdi></span>
            <Button kind="text" className="shrink-0" aria-label={t.addCards.undoCard(c.front)} loading={undoing === c.id} onClick={() => onUndo(c.id)}>{t.undo}</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export type ImportTableProps = {
  rows: { front: string; back: string; example?: string; result: keyof Texts["csv"]["results"] }[];
  onImport: () => void;
  loading?: boolean;
  /** How many cards were saved, once the import is done. */
  imported?: number;
  /** Shows "Study them now" after an import that saved cards. */
  studyHref?: string;
};

export function ImportTable({ rows, onImport, loading, imported, studyHref }: ImportTableProps) {
  const t = useTexts();
  const ready = rows.filter((r) => r.result === "ready").length;
  const skipped = rows.length - ready;
  return (
    <div className="flex flex-col gap-5 text-ink">
      <table className={table}>
        <thead>
          <tr>
            <th scope="col" className={head}>{t.front}</th>
            <th scope="col" className={head}>{t.back}</th>
            <th scope="col" className={`${head} hidden wide:table-cell`}>{t.example}</th>
            <th scope="col" className={head}>{t.csv.result}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const bad = r.result !== "ready" && r.result !== "in-deck";
            return (
              <tr key={i} className={bad ? "bg-error-soft" : r.result === "in-deck" ? "bg-skipped text-muted" : ""}>
                <th scope="row" className={`${cell} font-bold`}><bdi>{r.front}</bdi></th>
                <td className={cell}><bdi>{r.back}</bdi></td>
                <td className={`${cell} hidden text-muted wide:table-cell`}><bdi>{r.example}</bdi></td>
                <td className={`${cell} text-small font-semibold ${bad ? "text-error" : ""}`}>{t.csv.results[r.result]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {imported === undefined && <Button className="max-wide:w-full" loading={loading} disabled={ready === 0} onClick={onImport}>{t.csv.import(ready)}</Button>}
        <p role="status">
          {imported === undefined ? (skipped ? t.csv.skipped(skipped) : t.csv.allReady)
            : `${t.csv.added(imported)} ${imported < ready ? t.csv.restInDeck : t.csv.startAsHard(imported)}`}
        </p>
        {imported && studyHref ? <Button asChild className="max-wide:w-full"><Link href={studyHref}>{t.csv.studyNow(imported)}</Link></Button> : null}
      </div>
    </div>
  );
}

export type TodayPanelProps = {
  /** Such as "42 cards are ready for you". */
  title: string;
  /** The line under it. */
  text: string;
  /** The stages and the button, when cards are ready. */
  children?: ReactNode;
  /** Beside it, or below on a phone: today's flower, the week and the streak. */
  progress: ReactNode;
};

/** What there is to do today and what is done, on Home. Its title is the page's title. */
export function TodayPanel({ title, text, children, progress }: TodayPanelProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-wrap items-center gap-x-12 gap-y-8 rounded-3xl bg-blush px-5 pt-7 pb-6 text-ink wide:px-12 wide:py-11">
      <div className="flex min-w-0 flex-[1_1_440px] flex-col items-start gap-5">
        <h1 id={id} className="max-w-[460px] font-display text-title-name text-balance wide:text-display-hero">{title}</h1>
        <p className="max-w-[420px] text-lead text-pretty">{text}</p>
        {children}
      </div>
      <div className="flex min-w-0 flex-[1_1_340px] flex-col items-center gap-5">{progress}</div>
    </section>
  );
}

/** Each button shows only when it has a page to open. */
export type EmptyDeckProps = { addHref?: string; importHref?: string };

export function EmptyDeck({ addHref, importHref }: EmptyDeckProps) {
  const t = useTexts();
  return (
    <section className="rounded-3xl bg-blush px-5 py-7 text-ink wide:px-12 wide:py-11">
      <h2 className="font-display text-title-panel max-wide:text-[28px]">{t.deck.empty}</h2>
      <p className="mt-3 max-w-[420px] text-lead text-pretty">{t.deck.emptyText}</p>
      {(addHref || importHref) && (
        <div className="mt-6 flex flex-wrap gap-2.5">
          {addHref && <Button asChild className="max-wide:w-full"><Link href={addHref}>{t.deck.addCards}</Link></Button>}
          {importHref && <Button asChild kind="outline" size="lg" className="max-wide:w-full"><Link href={importHref}>{t.deck.importCsv}</Link></Button>}
        </div>
      )}
    </section>
  );
}
