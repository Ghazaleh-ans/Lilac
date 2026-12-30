import assert from "node:assert/strict";
import { test } from "node:test";
import { en } from "../texts/en.ts";
import { dailyWordsError, fewerWords, moreWords, readWords } from "./daily-words.ts";

test("the buttons go to the next multiple of five, from 1 to 200", () => {
  assert.deepEqual([200, 27, 25, 5, 1].map(fewerWords), [195, 25, 20, 1, 1]);
  assert.deepEqual([1, 25, 27, 198, 200].map(moreWords), [5, 30, 30, 200, 200]);
});

test("the field reads digits only, and the buttons fix a number a deck can't have", () => {
  assert.deepEqual(["", "0", "1", "201", "2a5", "-7", "۱۲۰", "٤٥"].map(readWords), [0, 0, 1, 201, 25, 7, 120, 45]);
  assert.deepEqual([0, 201, 999].map(fewerWords), [1, 200, 200]);
  assert.deepEqual([0, 201, 999].map(moreWords), [5, 200, 200]);
});

test("only a number from 1 to 200 is fine", () => {
  assert.deepEqual([0, 1, 200, 201].map((words) => !dailyWordsError(words, en)), [false, true, true, false]);
});
