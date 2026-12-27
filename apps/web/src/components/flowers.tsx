// Both flowers are hidden from screen readers. Pass an aria-label when no text next to them says the same.
import type { ComponentProps } from "react";
import { florets, OPEN_PETALS, SHAPES, type Stage } from "./florets";

const PETALS = [
  "M0 0C-8 -4 -9 -15 0 -18C9 -15 8 -4 0 0Z",
  "M0 0C4 -8 15 -9 18 0C15 9 4 8 0 0Z",
  "M0 0C8 4 9 15 0 18C-9 15 -8 4 0 0Z",
  "M0 0C-4 8 -15 9 -18 0C-15 -9 -4 -8 0 0Z",
];
const ALL_PETALS = PETALS.join("");

function Svg(props: ComponentProps<"svg">) {
  return <svg fill="currentColor" {...(props["aria-label"] ? { role: "img" } : { "aria-hidden": true })} {...props} />;
}

function Center() {
  return <circle r="2.8" fill="var(--flower-center)" />;
}

/** A card's stage, for dark backgrounds. The closed petals are a faint version of its color. */
function StagePetals({ stage }: { stage?: Stage }) {
  return (
    <>
      <path d={ALL_PETALS} opacity="0.28" />
      {stage && <path d={PETALS.slice(0, OPEN_PETALS[stage]).join("")} />}
      <Center />
    </>
  );
}

type FlowerProps = ComponentProps<"svg"> &
  ({ stage: Stage; petals?: undefined } | { stage?: undefined; petals: 0 | 1 | 2 | 3 | 4 | 5 });

/** One flower: a card's stage, or the day's open petals. Five petals make the lucky flower. */
export function Flower({ stage, petals, ...props }: FlowerProps) {
  const color = stage ? `var(--stage-${stage})` : petals === 5 ? "var(--purple)" : "var(--pink)";
  return (
    <Svg viewBox="-20 -20 40 40" color={color} {...props}>
      {stage ? (
        <StagePetals stage={stage} />
      ) : (
        <>
          {petals === 5 ? (
            [0, 72, 144, 216, 288].map((angle) => <path key={angle} d={PETALS[0]} transform={`rotate(${angle})`} />)
          ) : (
            <>
              <path d={ALL_PETALS} fill="var(--flower-closed)" />
              <path d={PETALS.slice(0, petals).join("")} />
            </>
          )}
          <Center />
        </>
      )}
    </Svg>
  );
}

type BlossomProps = ComponentProps<"svg"> & {
  deckId: string;
  /** How many of the deck's cards are in each stage. */
  cards: Record<Stage, number>;
  /** The small one for Home, or the large one for the deck's own page. */
  shape: keyof typeof SHAPES;
};

/** A deck's cards as a lilac blossom, for dark backgrounds. */
export function Blossom({ deckId, cards, shape, ...props }: BlossomProps) {
  const { width, height } = SHAPES[shape];
  return (
    <Svg viewBox={`0 0 ${width} ${height}`} {...props}>
      {florets(deckId, cards, shape).map(({ stage, transform }) => (
        <g key={transform} transform={transform} color={stage ? `var(--stage-${stage})` : "#ffffff"}>
          <StagePetals stage={stage} />
        </g>
      ))}
    </Svg>
  );
}
