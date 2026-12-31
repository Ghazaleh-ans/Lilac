import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv } from "../csv.ts";
import { directionOf, languageOf, languages, numbersIn, weekday } from "./languages.ts";
import { texts } from "./index.ts";

/** Every text with its place, such as "deck.new". A function is called with numbers, because all of them can write those. */
function all(value: unknown, place = ""): [string, string][] {
  if (typeof value === "string") return [[place, value]];
  // luckyDays is the only one that takes a list.
  if (typeof value === "function") return [0, 1, 2, 5].map((n) => [`${place}(${n})`, value(place === ".home.luckyDays" ? Array(n).fill("x") : n, n)]);
  return Object.entries(value as object).flatMap(([key, inner]) => all(inner, `${place}.${key}`));
}

test("every language has the same texts as English", () => {
  const places = all(texts.en).map(([place]) => place);
  for (const language of languages) {
    const found = all(texts[language]);
    assert.deepEqual(found.map(([place]) => place), places, language);
    // German and Persian put nothing after the address in these messages.
    assert.deepEqual(found.filter(([place, text]) => !text.trim() && !/^\.confirmBanner\.(ready|failed)\.1$/.test(place)), [], language);
  }
});

test("counts follow the language", () => {
  assert.deepEqual([0, 1, 2, 5000].map(texts.en.cards), ["0 cards", "1 card", "2 cards", "5,000 cards"]);
  assert.deepEqual([0, 1, 2, 5000].map(texts.de.cards), ["0 Karten", "1 Karte", "2 Karten", "5.000 Karten"]);
  assert.deepEqual([0, 1, 2, 5000].map(texts["pt-BR"].cards), ["0 cartão", "1 cartão", "2 cartões", "5.000 cartões"]);
  assert.deepEqual([0, 1, 2, 5000].map(texts.fa.cards), ["۰ کارت", "۱ کارت", "۲ کارت", "۵٬۰۰۰ کارت"]);
  assert.equal(numbersIn("pt-BR").plural(1_000_000, "one", "other"), "other"); // Portuguese has a third form for this.
});

test("Persian has only its own digits, and is the only language from right to left", () => {
  // Not the functions, which can write what they are given, or the German examples, which have a 10.
  const fixed = all(texts.fa).filter(([place]) => !/\)$|\.(sample|exampleFile)/.test(place));
  assert.deepEqual(fixed.filter(([, text]) => /[0-9٠-٩]/.test(text)), []);
  assert.deepEqual(languages.filter((language) => directionOf(language) === "rtl"), ["fa"]);
});

test("a total of one gets the singular", () => {
  const { de, "pt-BR": pt } = texts;
  assert.deepEqual([1, 2].map(de.deck.practiced), ["Wort heute geübt", "Wörtern heute geübt"]);
  assert.deepEqual([1, 2].map(pt.deck.practiced), ["palavra praticada hoje", "palavras praticadas hoje"]);
  assert.deepEqual([de.progress.known(1, 1), de.progress.known(1, 5), de.progress.known(2, 5)], ["1 von 1 Wort ist Gut oder Leicht", "1 von 5 Wörtern ist Gut oder Leicht", "2 von 5 Wörtern sind Gut oder Leicht"]);
  assert.deepEqual([1, 2].map(de.progress.wordsKnown), ["ist Gut oder Leicht", "sind Gut oder Leicht"]);
  assert.match(de.flowers.goal(1), /^Karte heute/);
  assert.match(de.results.goal[4](1), /^ Karte heute/);
  assert.match(pt.flowers.goal(1), /^cartão hoje/);
  assert.match(pt.results.goal[4](1), /^ cartão hoje/);
});

test("a shared level names the days in a row from the second one", () => {
  assert.deepEqual([1, 2].map((days) => texts.en.share.text(7, days)), ["I just reached level 7 on Lilac.", "I just reached level 7 on Lilac, with 2 days of practice in a row."]);
  assert.deepEqual(languages.map((language) => texts[language].share.text(7, 12)), [
    "I just reached level 7 on Lilac, with 12 days of practice in a row.",
    "Ich habe gerade Level 7 auf Lilac erreicht und 12 Tage in Folge gelernt.",
    "Acabei de chegar ao nível 7 no Lilac, com 12 dias seguidos de prática.",
    "همین حالا در Lilac به سطح ۷ رسیدم، با ۱۲ روز تمرین پشت سر هم.",
  ]);
});

test("the names of the days follow the language", () => {
  assert.deepEqual(languages.map((language) => weekday(language, "2027-01-31", "long")), ["Sunday", "Sonntag", "domingo", "یکشنبه"]);
  assert.deepEqual(languages.map((language) => weekday(language, "2027-01-31", "short")), ["Sun", "So", "dom.", "ی"]);
});

test("the example file's first line has column names, and every line fits", () => {
  for (const language of languages) {
    const file = parseCsv(texts[language].csv.exampleFile);
    assert.deepEqual([file.sides, file.lines?.length], [[0, 1, 2], 8], language);
  }
});

test("Lilac follows the device's choice, then the browser, and then takes English", () => {
  const pick = (browser?: string, cookie?: string) => languageOf(new Headers({ ...(browser !== undefined && { "accept-language": browser }), ...(cookie && { cookie }) }));
  assert.deepEqual(["de", "de-CH", "pt-PT,pt;q=0.9", "PT-br", "fa-IR", "fr,nl;q=0.8", "*", ""].map((browser) => pick(browser)), ["de", "de", "pt-BR", "pt-BR", "fa", "en", "en", "en"]);
  assert.equal(pick(), "en");
  assert.equal(pick("en;q=0.5, fr, pt;q=0.8"), "pt-BR");
  assert.equal(pick("de;q=0, en"), "en");
  assert.equal(pick("de", "a=b; language=pt-BR"), "pt-BR");
  assert.equal(pick("de", "language=xx; other_language=en"), "de");
});
