// Where a blossom's small flowers go, and how far each one is open.
// The numbers come from the Home and Deck pages in docs/design/Lilac-flashcards.html.
import type { stage } from "../db/schema.ts";

export type Stage = (typeof stage.enumValues)[number];

// In study order.
export const openPetals = { hard: 1, tricky: 2, good: 3, easy: 4 } as const satisfies Record<Stage, number>;
export const stages = Object.keys(openPetals) as Stage[];

/** Each quarter of the daily goal opens a petal. */
export const dailyPetals = (done: number, goal: number) => (goal > 0 ? Math.min(4, Math.floor((done / goal) * 4)) : 0);

export const shapes = {
  card: { width: 200, height: 210, rows: [1, 2, 3, 4, 5, 6, 5, 4, 2], gap: 30, top: 20, rowHeight: 21, mix: 7, scale: 0.88, grow: 0.22 },
  page: { width: 240, height: 290, rows: [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 2], gap: 32, top: 22, rowHeight: 24.5, mix: 8, scale: 0.92, grow: 0.24 },
  login: { width: 408, height: 720, rows: [1, 2, 3, 4, 6, 6, 8, 8, 9, 10, 11, 11, 12, 11, 12, 11, 11, 10, 10, 8, 7, 5, 3], gap: 36, top: 0, rowHeight: 32, mix: 60, scale: 0.95, grow: 0.4 },
};

/** How many cards are Hard, Tricky, Good and Easy. */
export type StageCounts = [number, number, number, number];

export const cardCount = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

/** A deck's own number, from its uuid, so its lilac always looks the same. */
export const deckSeed = (deckId: string) => parseInt(deckId.slice(0, 4), 16);

/** A floret without a stage is closed, which happens only in an empty deck. */
export function florets(seed: number, counts: StageCounts, shape: keyof typeof shapes) {
  const { width, rows, gap, top, rowHeight, mix, scale, grow } = shapes[shape];
  // Looks random, but the same seed always gets the same numbers.
  const random = (n: number) => {
    const v = Math.sin((n + seed) * 91.7) * 43758.5;
    return v - Math.floor(v);
  };
  const spots = rows.reduce((a, b) => a + b);
  const total = counts.reduce((a, b) => a + b);
  let sum = 0;
  const ends = counts.map((n) => ((sum += n) / total) * spots);
  let k = 0;
  return rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, i) => {
      k++;
      // Moved up or down a little, so the stages mix where they meet.
      const at = Math.max(0, Math.min(spots - 0.01, k - 0.5 + (random(k) - 0.5) * mix));
      const x = width / 2 + (i - (count - 1) / 2) * gap + (random(k + 7) - 0.5) * 7;
      return {
        stage: stages[ends.findIndex((end) => at < end)] as Stage | undefined,
        transform: `translate(${x.toFixed(1)} ${(top + row * rowHeight).toFixed(1)}) rotate(${Math.round(random(k + 5) * 90)}) scale(${(scale + random(k + 9) * grow).toFixed(2)})`,
      };
    }),
  );
}
