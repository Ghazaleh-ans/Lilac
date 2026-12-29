import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCards, decode, parseCsv } from "./csv.ts";

const lines = (text: string) => parseCsv(text).lines;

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

test("a first line with column names isn't a card, and says which column is which", () => {
  assert.deepEqual(parseCsv("Example,Back,Front\nJa!,yes,ja"), { lines: [["Ja!", "yes", "ja"]], columns: ["Example", "Back", "Front"], sides: [2, 1, 0] });
  assert.deepEqual(parseCsv("Wort;Übersetzung;\nja;yes;Ja!"), { lines: [["ja", "yes", "Ja!"]], columns: ["Wort", "Übersetzung", "Column 3"], sides: [0, 1, -1] });
  assert.deepEqual(parseCsv("Wort,word"), { lines: [["Wort", "word"]], columns: ["Column 1", "Column 2"], sides: [0, 1, -1] });
});

test("empty lines are left out", () => {
  assert.deepEqual(lines("\n\nja,yes\n \n,,\nnein,no\n\n"), [["ja", "yes"], ["nein", "no"]]);
  assert.deepEqual(parseCsv(" \n"), { lines: [], columns: [], sides: [-1, -1, -1] });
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
});
