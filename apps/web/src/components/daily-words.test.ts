import assert from "node:assert/strict";
import { test } from "node:test";
import { fewerWords, moreWords, readWords } from "./daily-words.ts";

test("the buttons go to the next multiple of five, from 1 to 200", () => {
  assert.deepEqual([200, 27, 25, 5, 1].map(fewerWords), [195, 25, 20, 1, 1]);
  assert.deepEqual([1, 25, 27, 198, 200].map(moreWords), [5, 30, 30, 200, 200]);
});

test("only a number from 1 to 200 counts", () => {
  assert.deepEqual(["", "0", "1", "200", "201", "2a5", "-7"].map((text) => readWords(text).words), [undefined, undefined, 1, 200, undefined, 25, 7]);
});
