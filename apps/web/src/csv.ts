import type { NewCard } from "./cards.ts";

/** The most lines in one import. */
export const maxLines = 5000;
/** In bytes. The app takes three times as much in one request, as one column can fill all three sides (next.config.ts). */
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
  const endLine = () => { endCell(); lines.push(line); line = []; };
  for (let i = 0; i < text.length; i++) {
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
  return lines.filter((l) => l.some(Boolean));
}

// For the front, the back and the example.
const columnNames = [
  /^(front|word|term|question|vorderseite|wort)$/i,
  /^(back|translation|meaning|definition|answer|rückseite|übersetzung|bedeutung)$/i,
  /^(example|sentence|example sentence|beispiel|beispielsatz)$/i,
];

/** The lines of a CSV file without empty ones, the names of its columns, and which columns are the front, back and example. -1 is none. */
export function parseCsv(text: string) {
  const clean = text.replace(/\r\n?/g, "\n");
  // The separator that divides the most lines. Commas are last, because they are also in sentences.
  const [lines] = ["\t", ";", ","]
    .map((separator) => split(clean, separator))
    .sort((a, b) => b.filter((l) => l.length > 1).length - a.filter((l) => l.length > 1).length);
  const named = columnNames.map((name) => (lines[0] ?? []).findIndex((cell) => name.test(cell)));
  // Both, so a card such as "Wort, word" isn't lost.
  const hasNames = named[0] >= 0 && named[1] >= 0;
  const width = lines.reduce((most, l) => Math.max(most, l.length), 0);
  return {
    lines: hasNames ? lines.slice(1) : lines,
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
