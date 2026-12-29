// What you see when a deck is finished for the day: the message, and where the flowers go.
const messages = [
  ["Look what you grew today", "A few words a day doesn't feel like much. Give it a season and it's a garden."],
  ["You came back, and it shows", "Some of those words were stubborn. You stayed with them anyway."],
  ["One day you'll just say it", "The words you practiced today will come to you mid-sentence, before you go looking for them."],
  ["Today is in full bloom", "You did what you set out to do. Rest now, and let the words settle in."],
  ["Small days grow big things", "Nobody sees a lilac open. Then one morning the whole street can smell it."],
];

/** The title and the line under it for a day like 2027-01-31. Each day has the next one. */
export const bloomMessage = (day: string) => messages[(Date.parse(day) / 86_400_000) % messages.length];

const outer = ["fill-accent", "fill-action", "fill-deck-berry", "fill-accent", "fill-stage-hard"];
const middle = ["fill-stage-good", "fill-stage-hard", "fill-accent", "fill-surface", "fill-action"];
const inner = ["fill-surface", "fill-stage-good", "fill-stage-tricky", "fill-stage-easy"];

/** Fills a box of w by h with flowers, around words that are t high in its middle. */
export function bloom({ w, h, t }: { w: number; h: number; t: number }) {
  if (!w) return [];
  const random = (n: number) => { const v = Math.sin((n + 1) * 91.7) * 43758.5; return v - Math.floor(v); };
  const phone = w < 760;
  const step = phone ? 34 : 42;
  const clearX = phone ? w / 2 + 70 : 410;
  const clearY = (t / 2) * 1.12 + 40;
  const out: { move: string; color: string; wait: number }[] = [];
  let k = 0;
  for (let y = -10, r = 0; y <= h + 20; y += step * 0.88, r++) {
    for (let x = r % 2 ? 0 : -step / 2; x <= w + step; x += step) {
      k++;
      const px = x + (random(k) - 0.5) * step * 0.5;
      const py = y + (random(k + 400) - 0.5) * step * 0.5;
      // How far outside the words this one is: 1 is their edge.
      const far = (Math.abs((px - w / 2) / clearX) ** 4 + Math.abs((py - h / 2) / clearY) ** 4) ** 0.25;
      if (far < 1) continue;
      const edge = Math.min(1, (far - 1) / 0.45);
      if (random(k + 800) > 0.3 + edge * 0.8) continue;
      const set = edge > 0.75 ? outer : edge > 0.3 ? middle : inner;
      const size = (0.5 + edge * 0.65 + random(k + 1200) * 0.3) * (phone ? 0.85 : 1);
      out.push({
        color: set[Math.floor(random(k + 1600) * set.length)],
        wait: Math.round((1 - edge) * 700 + random(k + 2000) * 250),
        move: `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${Math.round(random(k + 2400) * 90)}) scale(${size.toFixed(2)})`,
      });
    }
  }
  return out;
}
