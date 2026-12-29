import assert from "node:assert/strict";
import { test } from "node:test";
import { dailyPetals, deckSeed, florets, openPetals, stages, type StageCounts } from "./florets.ts";

const drawn = (counts: StageCounts) => florets(1, counts, "page").map((f) => f.stage);

test("each stage opens one petal more", () => {
  assert.deepEqual(openPetals, { hard: 1, tricky: 2, good: 3, easy: 4 });
});

test("each quarter of the daily goal opens a petal", () => {
  assert.deepEqual([0, 2, 3, 5, 7, 8, 9, 10, 30].map((done) => dailyPetals(done, 10)), [0, 0, 1, 2, 2, 3, 3, 4, 4]);
  assert.deepEqual([0, 1, 2, 3].map((done) => dailyPetals(done, 3)), [0, 1, 2, 4]);
  assert.deepEqual([2, 3, 5, 6, 8, 9, 11, 12].map((done) => dailyPetals(done, 12)), [0, 1, 1, 2, 2, 3, 3, 4]);
  assert.equal(dailyPetals(0, 0), 0);
});

test("an empty deck has a closed lilac", () => {
  assert.deepEqual(drawn([0, 0, 0, 0]), Array(45).fill(undefined));
});

test("a deck with one stage has only flowers of that stage", () => {
  stages.forEach((stage, i) => {
    assert.deepEqual(drawn(stages.map((_, j) => Number(i === j)) as StageCounts), Array(45).fill(stage));
  });
});

test("a deck shows its share of each stage", () => {
  // The example deck in the design: 4 Hard, 10 Tricky, 15 Good and 16 Easy flowers.
  const all = drawn([15, 28, 53, 52]);
  assert.deepEqual(stages.map((stage) => all.filter((s) => s === stage).length), [4, 10, 15, 16]);
});

test("the same deck always looks the same, and another deck looks different", () => {
  const lilac = (deckId: string) => florets(deckSeed(deckId), [1, 2, 3, 4], "card");
  const deckId = "0a01c3c4-5b1e-4c55-9f6f-1f6f2a8f0b11";
  assert.deepEqual(lilac(deckId), lilac(deckId));
  assert.notDeepEqual(lilac(deckId), lilac("ffa1c3c4-5b1e-4c55-9f6f-1f6f2a8f0b11"));
});
