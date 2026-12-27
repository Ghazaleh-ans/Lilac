import assert from "node:assert/strict";
import { test } from "node:test";
import { florets, OPEN_PETALS } from "./florets.ts";

const deckId = "0001a3c4-5b1e-4c55-9f6f-1f6f2a8f0b11";
const none = { hard: 0, tricky: 0, good: 0, easy: 0 };
const stages = (cards: typeof none) => florets(deckId, cards, "page").map((f) => f.stage);

test("each stage opens one petal more", () => {
  assert.deepEqual(OPEN_PETALS, { hard: 1, tricky: 2, good: 3, easy: 4 });
});

test("an empty deck has a closed blossom", () => {
  assert.deepEqual(stages(none), Array(45).fill(undefined));
});

test("a deck with one stage has only flowers of that stage", () => {
  for (const stage of ["hard", "tricky", "good", "easy"]) {
    assert.deepEqual(stages({ ...none, [stage]: 1 }), Array(45).fill(stage));
  }
});

test("a deck shows its share of each stage", () => {
  const drawn = stages({ hard: 15, tricky: 28, good: 53, easy: 52 });
  // The example deck in the design: 4 Hard, 10 Tricky, 15 Good and 16 Easy flowers.
  const count = (stage: string) => drawn.filter((s) => s === stage).length;
  assert.deepEqual(["hard", "tricky", "good", "easy"].map(count), [4, 10, 15, 16]);
});

test("the same deck always looks the same, and another deck looks different", () => {
  const cards = { hard: 1, tricky: 2, good: 3, easy: 4 };
  assert.deepEqual(florets(deckId, cards, "card"), florets(deckId, cards, "card"));
  assert.notDeepEqual(florets(deckId, cards, "card"), florets(`ffff${deckId.slice(4)}`, cards, "card"));
});
