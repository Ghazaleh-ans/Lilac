import assert from "node:assert/strict";
import { test } from "node:test";
import type { Stage } from "./components/florets.ts";
import { hasLuckyRun } from "./lucky-flower.ts";

const good = (cards: number) => Array<Stage>(cards).fill("good");

test("8 cards in a row without a Hard are lucky, and 7 aren't", () => {
  assert.deepEqual([0, 7, 8, 16].map((cards) => hasLuckyRun(good(cards))), [false, false, true, true]);
  assert.equal(hasLuckyRun(["tricky", "easy", ...good(6)]), true);
});

test("a Hard starts the run again", () => {
  assert.equal(hasLuckyRun([...good(7), "hard", ...good(7)]), false);
  assert.equal(hasLuckyRun([...good(7), "hard", ...good(8)]), true);
  assert.equal(hasLuckyRun([...good(8), "hard"]), true);
});
