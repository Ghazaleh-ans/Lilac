import type { NewCard } from "./cards.ts";

/** The most lines in one import. */
export const maxLines = 5000;
/** In bytes. bodySizeLimit in next.config.ts depends on it. */
export const maxFileSize = 2_000_000;

/** Why a card can't be saved, or undefined when it's fine. */
export function cardProblem({ front, back }: Pick<NewCard, "front" | "back">): "no-front" | "no-back" | "too-long" | undefined {
  if (!front.trim()) return "no-front";
  if (!back.trim()) return "no-back";
  // Whole characters in one letter form, as the database counts them. An emoji has a .length of 2 or more.
  if ([...front.trim().normalize("NFC")].length > 500) return "too-long";
}

/** A file's text. Excel also saves UTF-16 ("Unicode text"), and older versions save Windows-1252. */
export function decode(file: ArrayBuffer) {
  const [first, second] = new Uint8Array(file);
  if (first === 0xff && second === 0xfe) return new TextDecoder("utf-16le").decode(file);
  if (first === 0xfe && second === 0xff) return new TextDecoder("utf-16be").decode(file);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(file);
  } catch {
    return new TextDecoder("windows-1252").decode(file);
  }
}

function split(text: string, separator: string) {
  const lines: string[][] = [];
  let line: string[] = [], cell = "", quoted = false;
  const endCell = () => { line.push(cell.trim()); cell = ""; };
  const endLine = () => { endCell(); if (line.some(Boolean)) lines.push(line); line = []; };
  // Stops when there are too many lines, even if the first one has column names.
  for (let i = 0; i < text.length && lines.length < maxLines + 2; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += c; i++; }
      else quoted = false;
    } else if (c === '"' && !cell.trim()) { cell = ""; quoted = true; }
    else if (c === separator) endCell();
    else if (c === "\n") endLine();
    else cell += c;
  }
  endLine();
  // How much of the file this separator divides. A quote that never ends would take the rest of the file into one cell.
  const divided = quoted ? 0 : lines.filter((l) => l.length > 1).length / (lines.length || 1);
  return { lines, quoted, divided };
}

// For the front, the back and the example.
const columnNames = [
  /^(front|word|term|question|vorderseite|wort)$/i,
  /^(back|translation|meaning|definition|answer|rückseite|übersetzung|bedeutung)$/i,
  /^(example|sentence|example sentence|beispiel|beispielsatz)$/i,
];

/** The lines of a CSV file without empty ones, the names of its columns, and which columns are the front, back and example. -1 is none. Or what's wrong with the file. */
export function parseCsv(text: string) {
  const clean = text.replace(/\r\n?/g, "\n");
  // Commas are last, because they are also in sentences.
  const found = ["\t", ";", ","].map((separator) => split(clean, separator)).sort((a, b) => b.divided - a.divided);
  const [{ lines, divided }] = found;
  if (!divided && found.some((f) => f.quoted)) return { error: "A text in quotes doesn't end in this file. Add the missing quote and try again." };
  const named = columnNames.map((name) => (lines[0] ?? []).findIndex((cell) => name.test(cell)));
  // Both, so a card such as "Wort, word" isn't lost.
  const hasNames = named[0] >= 0 && named[1] >= 0;
  const width = lines.reduce((most, l) => Math.max(most, l.length), 0);
  const cards = hasNames ? lines.slice(1) : lines;
  if (!cards.length) return { error: "This file has no cards." };
  if (cards.length > maxLines) return { error: `This file has more than ${maxLines.toLocaleString("en")} lines. Split it into smaller files.` };
  if (width > 50) return { error: "This file has more than 50 columns. Keep only the ones for your cards." };
  return {
    lines: cards,
    columns: Array.from({ length: width }, (_, i) => (hasNames && lines[0][i]) || `Column ${i + 1}`),
    sides: hasNames ? named : [0, 1, 2].map((i) => (i < width ? i : -1)),
  };
}

/** Each card with its result. "in-deck" is also for a front that is earlier in the file. */
export function checkCards(cards: NewCard[], fronts: Iterable<string>) {
  const taken = new Set(fronts);
  return cards.map((card) => {
    const front = card.front.trim().normalize("NFC");
    const result = cardProblem(card) ?? (taken.has(front) ? "in-deck" as const : "ready" as const);
    if (result === "ready") taken.add(front);
    return { ...card, result };
  });
}
