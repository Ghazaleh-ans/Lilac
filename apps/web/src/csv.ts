import type { NewCard } from "./cards.ts";

/** The most lines in one import. */
export const maxLines = 5000;
/** In bytes. bodySizeLimit in next.config.ts depends on it. */
export const maxFileSize = 2_000_000;

/** A front in the form that decides if two are the same: one letter form (NFC), and "ی" and "ک" for their Arabic look-alikes. The unique index on cards does the same. */
const sameFront = (front: string) => front.trim().normalize("NFC").replaceAll("ي", "ی").replaceAll("ك", "ک");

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
  /^(front|word|term|question|vorderseite|wort|frente|palavra|termo|pergunta|رو|روی کارت|کلمه|واژه|لغت|عبارت|پرسش|سوال|سؤال)$/i,
  /^(back|translation|meaning|definition|answer|rückseite|übersetzung|bedeutung|verso|tradução|significado|definição|resposta|پشت|پشت کارت|ترجمه|معنی|معنا|تعریف|پاسخ|جواب)$/i,
  /^(example|sentence|example sentence|beispiel|beispielsatz|exemplo|frase|frase de exemplo|مثال|نمونه|جمله|جمله مثال|جملهٔ مثال|جمله نمونه)$/i,
];

/** The lines of a CSV file without empty ones, the names of its columns, and which columns are the front, back and example. -1 is none, and a column without a name has an empty one. Or what's wrong with the file. */
export function parseCsv(text: string) {
  const clean = text.replace(/\r\n?/g, "\n");
  // Commas are last, because they are also in sentences.
  const found = ["\t", ";", ","].map((separator) => split(clean, separator)).sort((a, b) => b.divided - a.divided);
  const [{ lines, divided }] = found;
  if (!divided && found.some((f) => f.quoted)) return { error: "openQuote" as const };
  const named = columnNames.map((name) => (lines[0] ?? []).findIndex((cell) => name.test(sameFront(cell))));
  // Both, so a card such as "Wort, word" isn't lost.
  const hasNames = named[0] >= 0 && named[1] >= 0;
  const width = lines.reduce((most, l) => Math.max(most, l.length), 0);
  const cards = hasNames ? lines.slice(1) : lines;
  if (!cards.length) return { error: "noCards" as const };
  if (cards.length > maxLines) return { error: "tooManyLines" as const };
  if (width > 50) return { error: "tooManyColumns" as const };
  return {
    lines: cards,
    columns: Array.from({ length: width }, (_, i) => (hasNames && lines[0][i]) || ""),
    sides: hasNames ? named : [0, 1, 2].map((i) => (i < width ? i : -1)),
  };
}

/** Each card with its result. "in-deck" is also for a front that is earlier in the file. */
export function checkCards(cards: NewCard[], fronts: Iterable<string>) {
  const taken = new Set(Array.from(fronts, sameFront));
  return cards.map((card) => {
    const front = sameFront(card.front);
    const result = cardProblem(card) ?? (taken.has(front) ? "in-deck" as const : "ready" as const);
    if (result === "ready") taken.add(front);
    return { ...card, result };
  });
}
