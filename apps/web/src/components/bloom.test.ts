import assert from "node:assert/strict";
import { test } from "node:test";
import { en } from "../texts/en.ts";
import { bloom, bloomMessage } from "./bloom.ts";

const spots = (w: number, h: number, t: number) => bloom({ w, h, t }).map((f) => f.move.match(/-?[\d.]+/g)!.map(Number));

test("no flower stands on the words, on phone or desktop", () => {
  for (const [w, h, t, half] of [[390, 844, 340, 171], [1280, 832, 380, 300]]) {
    const all = spots(w, h, t);
    assert.ok(all.length > 100);
    assert.deepEqual(all.filter(([x, y]) => Math.abs(x - w / 2) < half && Math.abs(y - h / 2) < t / 2), []);
  }
});

test("five days in a row show five different messages, also into a new year", () => {
  const messages = ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"].map((day) => bloomMessage(day, en));
  assert.equal(new Set(messages.map(([title]) => title)).size, 5);
  assert.equal(bloomMessage("2027-01-04", en), messages[0]);
});

test("there are no flowers before the page is measured", () => {
  assert.deepEqual(bloom({ w: 0, h: 0, t: 0 }), []);
});
