"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, CsvDropZone, FormError, ImportTable, SelectField } from "../../../../../components";
import { checkCards, decode, maxFileSize, maxLines, parseCsv } from "../../../../../csv";
import type { NewCard } from "../../../../../cards";
import { useMessages, useTexts } from "../../../../../texts/use-texts";
import { getFronts } from "../../../actions";

type ImportCardsProps = {
  /** A deck's id, or "new". */
  deck: string;
  /** Anything that is new after this deck's cards changed. The deck is then checked again. */
  changed: unknown;
  saving: boolean;
  /** Gives back the deck and how many cards were saved, or undefined when it didn't work. */
  onImport: (lines: NewCard[]) => Promise<{ deckId: string; saved: number } | undefined>;
};

export function ImportCards({ deck, changed, saving, onImport }: ImportCardsProps) {
  const t = useTexts();
  const [file, setFile] = useState<Extract<ReturnType<typeof parseCsv>, { lines: unknown }> & { name: string }>();
  const [sides, setSides] = useState<number[]>([]);
  const [fronts, setFronts] = useState<{ file: unknown; deck: string; changed: unknown; list: string[] }>();
  const [done, setDone] = useState<{ deck: string; cards: NewCard[]; rows: ReturnType<typeof checkCards>; saved: number }>();
  const [error, setError] = useMessages("");
  const [closed, setClosed] = useState(false);
  const another = useRef<HTMLButtonElement>(null);
  const latest = useRef<File>(null);

  const cards = useMemo(() => file?.lines.map((line) => {
    const [front, back, example] = sides.map((column) => line[column] ?? "");
    return { front, back, example };
  }) ?? [], [file, sides]);
  // An older check doesn't count, because it can have a card that is gone now.
  const known = deck === "new" ? [] : fronts?.file === file && fronts?.deck === deck && fronts.changed === changed ? fronts.list : undefined;
  // Until another deck or column is picked, the table stays as it was imported.
  const imported = done?.deck === deck && done.cards === cards ? done : undefined;
  const rows = imported?.rows ?? (known && checkCards(cards, known));

  useEffect(() => {
    if (!file || deck === "new") return;
    let old = false;
    getFronts(deck).then(
      (list) => { if (!old) { setFronts({ file, deck, changed, list }); setError(""); } },
      () => { if (!old) setError(t.csv.notChecked); },
    );
    return () => { old = true; };
  }, [file, deck, changed, t, setError]);

  async function open(chosen: File) {
    latest.current = chosen;
    setError("");
    if (!/\.(csv|tsv|txt)$/i.test(chosen.name)) return setError(t.csvErrors.wrongType);
    if (chosen.size > maxFileSize) return setError(t.csvErrors.tooLarge(maxLines));
    const text = await chosen.arrayBuffer().then(decode, () => "\0");
    if (latest.current !== chosen) return; // Another file was chosen in the meantime.
    if (text.includes("\0")) return setError(t.csvErrors.unreadable); // Not a text file.
    const parsed = parseCsv(text);
    if (parsed.error !== undefined) {
      const error = t.csvErrors[parsed.error];
      return setError(typeof error === "string" ? error : error(maxLines));
    }
    setFile({ ...parsed, name: chosen.name });
    setSides(parsed.sides);
  }

  async function add() {
    if (!rows) return;
    const result = await onImport(rows.filter((row) => row.result === "ready").map(({ front, back, example }) => ({ front, back, example })));
    if (!result) return;
    setDone({ deck: result.deckId, cards, rows, saved: result.saved });
    another.current?.focus({ preventScroll: true }); // The Import button is gone.
  }

  if (!file) {
    return (
      <div className="flex flex-col items-start gap-3">
        <div className="w-full"><CsvDropZone onFile={open} autoFocus={closed} /></div>
        <FormError>{error}</FormError>
        <Button kind="text" onClick={() => open(new File([t.csv.exampleFile], t.csv.exampleName))}>{t.csv.tryExample}</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p className="min-w-0 text-lead wrap-anywhere"><strong>{file.name}</strong>, {t.cards(cards.length)}</p>
        {/* The part of the page that had the focus is gone. */}
        <Button kind="text" ref={another} autoFocus onClick={() => { setFile(undefined); setError(""); setClosed(true); }}>{t.csv.useAnother}</Button>
      </div>
      <div className="grid grid-cols-3 items-end gap-3">
        {[t.csv.frontColumn, t.csv.backColumn, t.csv.exampleColumn].map((label, i) => (
          <SelectField
            key={i}
            label={label}
            options={[...file.columns.map((name, column) => ({ value: String(column), label: name || t.csv.column(column + 1) })), { value: "-1", label: t.csv.none }]}
            value={String(sides[i])}
            onValueChange={(column) => setSides(sides.with(i, Number(column)))}
          />
        ))}
      </div>
      <FormError>{error}</FormError>
      {rows ? <ImportTable rows={rows} onImport={add} loading={saving} imported={imported?.saved} studyHref={`/decks/${deck}/study`} /> : !error && <p role="status">{t.csv.checking}</p>}
    </div>
  );
}
