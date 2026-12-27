// A deck's words a day, from 1 to 200. The buttons go to the next multiple of five.
const clamp = (words: number) => Math.min(200, Math.max(1, words));

export const fewerWords = (words: number) => clamp(words % 5 ? words - (words % 5) : words - 5);
export const moreWords = (words: number) => clamp(words - (words % 5) + 5);

/** What to show in the field, and the number if it's one a deck can have. */
export function readWords(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 3);
  const words = Number(digits);
  return { digits, words: words >= 1 && words <= 200 ? words : undefined };
}
