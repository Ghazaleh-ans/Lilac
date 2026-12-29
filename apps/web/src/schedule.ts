import type { Stage } from "./components/florets.ts";

type Settings = Record<Stage, [multiplyBy: number, shortest: number]>;
const normal: Settings = { easy: [3, 5], good: [2, 2], tricky: [0.5, 1], hard: [0.2, 1] };
const dayAfterHard: Settings = { easy: [1.5, 5], good: [1, 2], tricky: [0.5, 1], hard: [0.2, 1] };
const longest = 180;

/** What the schedule needs to know about a card. A new card was never reviewed. */
export type Reviewed = { stage: Stage; intervalDays: number; lastReviewedOn: string | null };

/** The card's new interval and the days until it comes back, by "Normal reviews" and "The day after a Hard" in the rules. Days are dates like 2027-01-31. */
export function nextReview(card: Reviewed, rating: Stage, today: string) {
  const afterHard = card.stage === "hard" && card.lastReviewedOn !== null;
  const [multiplyBy, shortest] = (afterHard ? dayAfterHard : normal)[rating];
  // Only Easy and Good count the extra days of a late review.
  const countsLateDays = card.lastReviewedOn !== null && !afterHard && (rating === "easy" || rating === "good");
  const last = countsLateDays ? (Date.parse(today) - Date.parse(card.lastReviewedOn!)) / 86_400_000 : card.intervalDays;
  const intervalDays = Math.min(longest, Math.max(shortest, Math.round(last * multiplyBy)));
  return { intervalDays, days: rating === "hard" ? 1 : intervalDays };
}
