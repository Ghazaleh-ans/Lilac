"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, CsvDropZone, FormError, ImportTable, SelectField, cardCount } from "../../../../../components";
import { checkCards, decode, maxFileSize, maxLines, parseCsv } from "../../../../../csv";
import type { NewCard } from "../../../../../cards";
import { getFronts } from "../../../actions";

const example = `front,back,example
der Termin,the appointment,Ich habe um 10 Uhr einen Termin.
die Erfahrung,the experience,Sie hat viel Erfahrung.
der Vorschlag,the suggestion,Hast du einen Vorschlag?
verhindern,to prevent,Wir müssen das verhindern.
ehrgeizig,ambitious,Er ist sehr ehrgeizig.
der Umzug,,Der Umzug ist im Mai.
die Voraussetzung,the requirement,Das ist eine Voraussetzung.
übrigens,by the way,"Übrigens, ich komme später."
`;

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
  const [file, setFile] = useState<Extract<ReturnType<typeof parseCsv>, { lines: unknown }> & { name: string }>();
  const [sides, setSides] = useState<number[]>([]);
  const [fronts, setFronts] = useState<{ file: unknown; deck: string; changed: unknown; list: string[] }>();
  const [done, setDone] = useState<{ deck: string; cards: NewCard[]; rows: ReturnType<typeof checkCards>; saved: number }>();
  const [error, setError] = useState("");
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
      () => { if (!old) setError("We can't check your deck. Check your connection and choose the file again."); },
    );
    return () => { old = true; };
  }, [file, deck, changed]);

  async function open(chosen: File) {
    latest.current = chosen;
    setError("");
    if (!/\.(csv|tsv|txt)$/i.test(chosen.name)) return setError("Choose a .csv, .tsv or .txt file.");
    if (chosen.size > maxFileSize) return setError(`This file is too large. Use at most ${maxLines.toLocaleString("en")} lines and 2 MB.`);
    const text = await chosen.arrayBuffer().then(decode, () => "\0");
    if (latest.current !== chosen) return; // Another file was chosen in the meantime.
    if (text.includes("\0")) return setError("We can't read this file. Save it as a CSV file and try again."); // Not a text file.
    const parsed = parseCsv(text);
    if (parsed.error !== undefined) return setError(parsed.error);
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
        <Button kind="text" onClick={() => open(new File([example], "german-words.csv"))}>Try it with an example file</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p className="min-w-0 text-lead wrap-anywhere"><strong>{file.name}</strong>, {cardCount(cards.length)}</p>
        {/* The part of the page that had the focus is gone. */}
        <Button kind="text" ref={another} autoFocus onClick={() => { setFile(undefined); setError(""); setClosed(true); }}>Use another file</Button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {["Front", "Back", "Example"].map((side, i) => (
          <SelectField
            key={side}
            label={`${side} column`}
            options={[...file.columns.map((label, column) => ({ value: String(column), label })), { value: "-1", label: "None" }]}
            value={String(sides[i])}
            onValueChange={(column) => setSides(sides.with(i, Number(column)))}
          />
        ))}
      </div>
      <FormError>{error}</FormError>
      {rows ? <ImportTable rows={rows} onImport={add} loading={saving} imported={imported?.saved} studyHref={`/decks/${deck}/study`} /> : !error && <p role="status">Checking your deck…</p>}
    </div>
  );
}
