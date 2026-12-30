// The languages of Lilac's own texts, and how it picks one. The rules are in "Languages" in docs/rules/lilac-rules.md.
export const languages = ["en", "de", "pt-BR", "fa"] as const;
export type Language = (typeof languages)[number];

/** Each in its own language, so people find theirs. */
export const languageNames: Record<Language, string> = { en: "English", de: "Deutsch", "pt-BR": "Português", fa: "فارسی" };

export const directionOf = (language: Language) => (language === "fa" ? "rtl" : "ltr");

/** For something a person wrote, inside one of Lilac's sentences: these invisible characters keep its direction apart. An element has <bdi> or dir="auto". */
export const isolate = (text: string) => `\u2068${text}\u2069`;

/** Keeps the choice on this device, for the pages without a login. */
export const languageCookie = "language";

/** Marks a choice made without a login. The next login saves it in the account, over the language there. */
export const newChoiceCookie = "language-chosen";

/** The language for someone whose account has none: the one chosen on this device, or else the browser's first one that Lilac has. */
export function languageOf(headers: Headers): Language {
  const chosen = headers.get("cookie")?.match(/(?:^|;\s*)language=([^;]*)/)?.[1];
  const wanted = (headers.get("accept-language") ?? "").split(",").map((part) => {
    const [tag, q = "1"] = part.trim().split(/\s*;\s*q=/i);
    return { base: tag.split("-")[0].toLowerCase(), q: Number(q) || 0 };
  });
  // Without the region, so Portuguese from Portugal gets the one from Brazil and not English.
  const known = wanted.filter(({ q }) => q > 0).sort((a, b) => b.q - a.q).map(({ base }) => languages.find((language) => language.split("-")[0] === base));
  return languages.find((language) => language === chosen) ?? known.find(Boolean) ?? "en";
}

/** The name of a day like 2027-01-31, such as "Sun" or "Sunday". Persian's short names are the long ones, which don't fit on a phone, so it gets the letters of its calendars. */
export const weekday = (language: Language, day: string | number, length: "short" | "long") =>
  new Date(day).toLocaleDateString(language, { weekday: language === "fa" && length === "short" ? "narrow" : length, timeZone: "UTC" });

/** Writes numbers and picks the word that goes with them, as this language does. */
export function numbersIn(language: Language) {
  const rules = new Intl.PluralRules(language);
  const plural = (n: number, one: string, other: string) => (rules.select(n) === "one" ? one : other);
  const num = (n: number) => n.toLocaleString(language);
  return { num, plural, count: (n: number, one: string, other: string) => `${num(n)} ${plural(n, one, other)}` };
}
