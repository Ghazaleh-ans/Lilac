// Every row of the tables in docs/rules/lilac-rules.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Stage } from "./components/florets.ts";
import { nextReview, type Reviewed } from "./schedule.ts";

const ratings: Stage[] = ["easy", "good", "tricky", "hard"];
const lastReviewedOn = "2027-02-20"; // The reviews cross the end of a month.
const daysLater = (days: number) => new Date(Date.parse(lastReviewedOn) + days * 86_400_000).toISOString().slice(0, 10);
const unseen: Reviewed = { stage: "hard", intervalDays: 0, lastReviewedOn: null };
/** The days for Easy, Good, Tricky and Hard, then the shorter interval after Hard. */
const row = (card: Reviewed, today: string) => [...ratings.map((r) => nextReview(card, r, today).days), nextReview(card, "hard", today).intervalDays];

test("a review on time", () => {
  assert.deepEqual(row(unseen, lastReviewedOn), [5, 2, 1, 1, 1]);
  for (const [intervalDays, ...expected] of [
    [5, 15, 10, 3, 1, 1],
    [15, 45, 30, 8, 1, 3],
    [30, 90, 60, 15, 1, 6],
    [45, 135, 90, 23, 1, 9],
    [90, 180, 180, 45, 1, 18],
  ]) {
    assert.deepEqual(row({ stage: "good", intervalDays, lastReviewedOn }, daysLater(intervalDays)), expected, `${intervalDays} days`);
  }
});

test("the same rating every time, up to 180 days", () => {
  for (const [rating, expected] of [["easy", [5, 15, 45, 135, 180, 180]], ["good", [2, 4, 8, 16, 32, 64]]] as const) {
    let card = unseen;
    const days = expected.map(() => {
      const next = nextReview(card, rating, daysLater(card.intervalDays));
      card = { stage: rating, intervalDays: next.intervalDays, lastReviewedOn };
      return next.days;
    });
    assert.deepEqual(days, expected);
  }
});

test("a late review counts the extra days only for Easy and Good", () => {
  assert.deepEqual(row({ stage: "good", intervalDays: 10, lastReviewedOn }, daysLater(15)), [45, 30, 5, 1, 2]);
  assert.deepEqual(row({ stage: "easy", intervalDays: 180, lastReviewedOn }, daysLater(400)), [180, 180, 90, 1, 36]);
});

test("the day after a Hard, also when it's late", () => {
  for (const [before, shorter, ...expected] of [
    [0, 1, 5, 2, 1, 1, 1],
    [5, 1, 5, 2, 1, 1, 1],
    [15, 3, 5, 3, 2, 1, 1],
    [30, 6, 9, 6, 3, 1, 1],
    [45, 9, 14, 9, 5, 1, 2],
    [90, 18, 27, 18, 9, 1, 4],
  ]) {
    const card: Reviewed = before ? { stage: "good", intervalDays: before, lastReviewedOn } : unseen;
    const { intervalDays } = nextReview(card, "hard", daysLater(before));
    assert.equal(intervalDays, shorter);
    for (const late of [1, 20]) assert.deepEqual(row({ stage: "hard", intervalDays, lastReviewedOn }, daysLater(late)), expected, `${before} days`);
  }
});

test("after the day after a Hard, the card is on the normal schedule again", () => {
  assert.equal(nextReview({ stage: "good", intervalDays: 6, lastReviewedOn }, "good", daysLater(6)).days, 12);
});
