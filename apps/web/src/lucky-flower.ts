import type { Stage } from "./components/florets.ts";

/** How many cards in a row without a Hard earn a lucky flower. */
export const luckyRun = 8;

/** Says if these ratings of one session, in order, have such a run. */
export function hasLuckyRun(ratings: Stage[]) {
  let run = 0;
  return ratings.some((rating) => (run = rating === "hard" ? 0 : run + 1) === luckyRun);
}
