// A deck's words a day, from 1 to 200. The buttons go to the next multiple of five.
import type { Texts } from "../texts/index.ts";

const clamp = (words: number) => Math.min(200, Math.max(1, words));

export const fewerWords = (words: number) => clamp(words % 5 ? words - (words % 5) : words - 5);
export const moreWords = (words: number) => clamp(words - (words % 5) + 5);

/** The number typed in the field, also in Persian or Arabic digits, or 0 when there is none. It can be one a deck can't have. */
export const readWords = (text: string) => Number(text.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) % 16)).replace(/\D/g, "").slice(0, 3));

/** What to fix in a deck's words a day, or undefined when it's fine. */
export function dailyWordsError(words: number, t: Texts) {
  if (words < 1 || words > 200) return t.editDeck.wrongWords;
}
