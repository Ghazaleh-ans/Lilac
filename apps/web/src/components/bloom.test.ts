import assert from "node:assert/strict";
import { test } from "node:test";
import { bloom } from "./bloom.ts";

const spots = (w: number, h: number, t: number) => bloom({ w, h, t }).map((f) => f.move.match(/-?[\d.]+/g)!.map(Number));

test("no flower stands on the words, on phone or desktop", () => {
  for (const [w, h, t, half] of [[390, 844, 340, 171], [1280, 832, 380, 300]]) {
    const all = spots(w, h, t);
    assert.ok(all.length > 100);
    assert.deepEqual(all.filter(([x, y]) => Math.abs(x - w / 2) < half && Math.abs(y - h / 2) < t / 2), []);
  }
});

test("there are no flowers before the page is measured", () => {
  assert.deepEqual(bloom({ w: 0, h: 0, t: 0 }), []);
});
