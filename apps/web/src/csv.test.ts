import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCards, decode, parseCsv } from "./csv.ts";

function lines(text: string) {
  const file = parseCsv(text);
  assert.ok(file.lines);
  return file.lines;
}

test("commas, semicolons and tabs separate the columns", () => {
  for (const separator of [",", ";", "\t"]) {
    assert.deepEqual(lines(`die Tür${separator} the door \r\ndas Tor${separator}the gate`), [["die Tür", "the door"], ["das Tor", "the gate"]]);
  }
});

test("a comma or semicolon in a sentence isn't taken for the separator", () => {
  assert.deepEqual(lines("ja;yes;Ja, gern, klar, gut.\nnein;no;Nein, danke."), [["ja", "yes", "Ja, gern, klar, gut."], ["nein", "no", "Nein, danke."]]);
  assert.deepEqual(lines("das Haus,the house; home\ndas Tor,the gate"), [["das Haus", "the house; home"], ["das Tor", "the gate"]]);
});

test("text in quotes keeps its separators, quotes and line breaks", () => {
  assert.deepEqual(lines('ja, "yes, sure"\n"das ""Tor""","the\r\ngate",""\n5" lang,long'), [["ja", "yes, sure"], ['das "Tor"', "the\ngate", ""], ['5" lang', "long"]]);
});

test("quotes and line breaks decide between two separators", () => {
  assert.deepEqual(lines('front,back\nja,"yes; sure\nindeed; absolutely"'), [["ja", "yes; sure\nindeed; absolutely"]]);
});

test("a file that can't be right is refused", () => {
  const error = (text: string) => parseCsv(text).error;
  assert.equal(error('wort,"word,ex\nhund,dog,dog ex\nkatze,cat,cat ex'), "openQuote");
  for (const empty of ["", " \n", "front,back\n"]) assert.equal(error(empty), "noCards");
  assert.equal(lines(`front,back\n${"\na,b\n".repeat(5000)}`).length, 5000);
  for (const names of ["", "front,back\n"]) assert.equal(error(names + "a,b\n".repeat(5001)), "tooManyLines");
  assert.equal(error(`a${",".repeat(50)}`), "tooManyColumns");
});

test("a first line with column names isn't a card, and says which column is which", () => {
  assert.deepEqual(parseCsv("Example,Back,Front\nJa!,yes,ja"), { lines: [["Ja!", "yes", "ja"]], columns: ["Example", "Back", "Front"], sides: [2, 1, 0] });
  assert.deepEqual(parseCsv("Wort;Übersetzung;\nja;yes;Ja!"), { lines: [["ja", "yes", "Ja!"]], columns: ["Wort", "Übersetzung", ""], sides: [0, 1, -1] });
  assert.deepEqual(parseCsv("Wort,word"), { lines: [["Wort", "word"]], columns: ["", ""], sides: [0, 1, -1] });
});

test("Persian names of columns are known, also with the Arabic ي and ك, and a zero-width non-joiner stays", () => {
  assert.deepEqual(parseCsv("كلمه,معني,مثال\nمی\u200cروم,ich gehe,"), { lines: [["می\u200cروم", "ich gehe", ""]], columns: ["كلمه", "معني", "مثال"], sides: [0, 1, 2] });
});

test("empty lines are left out", () => {
  assert.deepEqual(lines("\n\nja,yes\n \n,,\nnein,no\n\n"), [["ja", "yes"], ["nein", "no"]]);
});

test("old Excel files, UTF-16 and UTF-8 all keep ä, ö and ü", () => {
  const text = "Tür;schön;Mädchen";
  const read = (bytes: Buffer) => decode(new Uint8Array(bytes).buffer);
  assert.equal(read(Buffer.from(text, "latin1")), text);
  assert.equal(read(Buffer.from([0x80])), "€"); // Windows-1252, not Latin-1.
  assert.equal(read(Buffer.from(text)), text);
  assert.equal(read(Buffer.from(`\ufeff${text}`)), text);
  assert.equal(read(Buffer.from(`\ufeff${text}`, "utf16le")), text);
  assert.equal(read(Buffer.from(`\ufeff${text}`, "utf16le").swap16()), text);
});

test("each line gets its result, and only the first of two equal fronts is ready", () => {
  const results = (cards: [string, string][], fronts: string[] = []) => checkCards(cards.map(([front, back]) => ({ front, back, example: "" })), fronts).map((c) => c.result);
  assert.deepEqual(results([["ja", "yes"], [" ", "no"], ["nein", ""], ["a".repeat(501), "x"], ["🌸".repeat(500), "x"]]), ["ready", "no-front", "no-back", "too-long", "ready"]);
  assert.deepEqual(results([["über", ""], ["über", "over"], [" über ".normalize("NFD"), "above"]]), ["no-back", "ready", "in-deck"]);
  assert.deepEqual(results([["ja", "yes"], ["nein", "no"]], ["ja"]), ["in-deck", "ready"]);
  assert.deepEqual(results([["یک", "one"], ["كتاب", "book"], ["کتاب", "book"]], ["يك"]), ["in-deck", "ready", "in-deck"]); // Arabic and Persian letters.
});
