// The end of a session that reached a new level: when it shows, and where its flowers go.
// The numbers come from the Level up page in docs/design/Lilac-flashcards.html.
import type { CSSProperties } from "react";

/** The session reached a level if the XP since that level started is less than the XP it earned. */
export const reachedLevel = (xp: number, cardsRated: number) => xp < cardsRated * 5;

const random = (n: number) => { const v = Math.sin((n + 3) * 91.7) * 43758.5; return v - Math.floor(v); };
const tones = ["fill-stage-hard", "fill-stage-good", "fill-surface", "fill-accent", "fill-petal-closed", "fill-petal-blue", "fill-action", "fill-stage-easy"];
const move = (x: number, y: number) => `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
/** Each flower starts somewhere in the middle of its movement. */
const time = (seconds: number, part: number) => ({ animationDuration: `${seconds.toFixed(1)}s`, animationDelay: `-${(part * seconds).toFixed(1)}s` });

/** Flowers and single petals that fall behind the whole page, in a box of w by h. */
const falling = (w: number, h: number, count: number, size: number, grow: number) => ({
  w, h,
  flowers: Array.from({ length: count }, (_, i) => {
    const y = random(i + 450) * h;
    const near = random(i + 520); // The near ones are larger, clearer and faster.
    const petal = i % 4 === 3;
    return {
      petal,
      color: tones[i % tones.length],
      opacity: 0.45 + near * 0.45,
      move: move(random(i + 400) * w, y),
      turn: `rotate(${Math.round(random(i + 480) * 90)}) scale(${(size + near * grow + (petal ? 0.3 : 0)).toFixed(2)})`,
      fall: { "--from": `${Math.round(-y - 70)}px`, "--to": `${Math.round(h + 70 - y)}px`, ...time(28 - near * 12, random(i + 540)) } as CSSProperties,
      sway: time(5 + random(i + 560) * 4, random(i + 580)),
    };
  }),
});
export const fallingOnPhone = falling(400, 1150, 18, 0.6, 0.7);
export const fallingOnDesktop = falling(1200, 800, 34, 0.75, 1.1);

const center = { x: 200, y: 202 };
/** Flowers that fly out from the middle of the card, 400 by 500, around the words in it. Unlike in the design, none stays on the name or the numbers, which are white like some of the flowers. */
export const burst = Array.from({ length: 200 }, (_, k) => ({ k, x: random(k) * 420 - 10, y: random(k + 50) * 520 - 10 }))
  .filter(({ x, y }) => y > 75 && y < 365 && ((x - center.x) / 130) ** 2 + ((y - center.y) / 150) ** 2 >= 1)
  .slice(0, 26)
  .map(({ k, x, y }) => ({
    color: tones[Math.floor(random(k + 90) * 7)],
    opacity: 0.6 + random(k + 210) * 0.4,
    move: move(x, y),
    turn: `rotate(${Math.round(random(k + 130) * 90)}) scale(${(0.55 + random(k + 170) * 0.6).toFixed(2)})`,
    fly: { "--from-x": `${(center.x - x).toFixed(1)}px`, "--from-y": `${(center.y - y).toFixed(1)}px`, ...time(7 + random(k + 250) * 5, random(k + 290)) } as CSSProperties,
  }));

/** The twelve small flowers around the large one. */
export const ring = Array.from({ length: 12 }, (_, i) => ({
  color: ["fill-stage-hard", "fill-stage-good", "fill-stage-tricky", "fill-stage-easy", "fill-petal-closed", "fill-surface"][i % 6],
  move: `rotate(${i * 30}) translate(0 -40) scale(0.3)`,
  wait: `${1150 + i * 70}ms`,
}));
