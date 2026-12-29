import { AccessibleIcon } from "radix-ui";
import { dailyPetals, florets, openPetals, shapes, type Stage, type StageCounts } from "./florets";

export const stageName: Record<Stage, string> = { hard: "Hard", tricky: "Tricky", good: "Good", easy: "Easy" };
const fill: Record<Stage, string> = { hard: "fill-stage-hard", tricky: "fill-stage-tricky", good: "fill-stage-good", easy: "fill-stage-easy" };

/** The four petals, clockwise from the top. */
export const petals = [
  "M0 0C-8 -4 -9 -15 0 -18C9 -15 8 -4 0 0Z",
  "M0 0C4 -8 15 -9 18 0C15 9 4 8 0 0Z",
  "M0 0C8 4 9 15 0 18C-9 15 -8 4 0 0Z",
  "M0 0C-4 8 -15 9 -18 0C-15 -9 -4 -8 0 0Z",
];
export const flower = petals.join("");
const fifths = [0, 72, 144, 216, 288];

export type StageFlowerProps = {
  stage: Stage;
  size?: number;
  /** Only when no word stands beside it. */
  label?: string;
};

export function StageFlower({ stage, size = 24, label }: StageFlowerProps) {
  const svg = (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true" className={`block shrink-0 ${fill[stage]}`}>
      <path d={flower} className="opacity-(--petal-unopened)" />
      <path d={petals.slice(0, openPetals[stage]).join("")} />
      <circle r="3" className="fill-eye" />
    </svg>
  );
  return label ? <AccessibleIcon.Root label={label}>{svg}</AccessibleIcon.Root> : svg;
}

export type StagePillProps = {
  stage: Stage;
  /** Shown before the name: "8 Hard". */
  count?: number;
};

export function StagePill({ stage, count }: StagePillProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-deep py-1 pr-3.5 pl-2 text-label whitespace-nowrap text-on-deep">
      <StageFlower stage={stage} />
      {count !== undefined && `${count} `}{stageName[stage]}
    </span>
  );
}

function OpenFlower({ open, size, label, className = "" }: { open: number; size: number; label: string; className?: string }) {
  return (
    <AccessibleIcon.Root label={label}>
      <svg width={size} height={size} viewBox="-19 -19 38 38" className={`block shrink-0 ${className}`}>
        <path d={flower} className="fill-petal-closed" />
        <path d={petals.slice(0, open).join("")} className="fill-action" />
        <circle r="2.6" className="fill-eye" />
      </svg>
    </AccessibleIcon.Root>
  );
}

const inWords = ["none", "one", "two", "three", "all"];

export type DailyFlowerProps = {
  done: number;
  goal: number;
  /** 104 on a deck's page. */
  size?: number;
  /** The flower's size when it changes with the screen: "size-30 wide:size-42" on Home. */
  className?: string;
  /** The line under the numbers. */
  children?: React.ReactNode;
};

export function DailyFlower({ done, goal, size = 120, className, children }: DailyFlowerProps) {
  const open = dailyPetals(done, goal);
  return (
    <div className="flex items-center gap-6 text-ink">
      <OpenFlower open={open} size={size} className={className} label={`Today's flower with ${inWords[open]} of four petals open`} />
      <div>
        <p className="font-display text-title-dialog">{done} of {goal}</p>
        <p className="max-w-[150px] leading-[1.35]">{children ?? `cards today. Each ${goal % 4 ? "quarter of the goal" : goal / 4} opens a petal.`}</p>
      </div>
    </div>
  );
}

export type LuckyFlowerProps = {
  size?: number;
  /** "found" is the pale one on the Results page. */
  look?: "solid" | "found";
  /** Its size when it changes with the screen: "size-45 wide:size-115" on Results. */
  className?: string;
};

const pale = ["fill-surface", "fill-stage-easy", "fill-surface", "fill-stage-easy", "fill-blush"];

export function LuckyFlower({ size = 32, look = "solid", className = "" }: LuckyFlowerProps) {
  return (
    <AccessibleIcon.Root label="Lucky five petal flower">
      <svg width={size} height={size} viewBox={look === "found" ? "-19 -19 38 38" : "-20 -20 40 40"} className={`block shrink-0 ${className}`}>
        {fifths.map((turn, i) => (
          <path key={turn} d={petals[0]} transform={`rotate(${turn})`} className={look === "found" ? pale[i] : "fill-accent"} />
        ))}
        <circle r="2.8" className="fill-eye" />
      </svg>
    </AccessibleIcon.Root>
  );
}

/** Four petals in one color, as in the logo and the streak. */
export function PlainFlower({ size = 32, className = "fill-accent" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true" className="block shrink-0">
      <path d={flower} className={className} />
      <circle r="2.8" className="fill-eye" />
    </svg>
  );
}

export type WeekStripProps = {
  /** Monday to Sunday, with their whole names. */
  days: { day: string; open: number; lucky?: boolean; today?: boolean }[];
};

export function WeekStrip({ days }: WeekStripProps) {
  return (
    <div className="grid w-full max-w-[400px] grid-cols-7 gap-1">
      {days.map((d) => (
        <div key={d.day} aria-current={d.today ? "date" : undefined} className="flex flex-col items-center gap-0.5 rounded-md py-1.5 text-label text-ink aria-[current=date]:bg-surface">
          {d.lucky ? <LuckyFlower /> : <OpenFlower open={d.open} size={32} label={`${d.open} of four petals`} />}
          {d.day.slice(0, 3)}
        </div>
      ))}
    </div>
  );
}

export type LilacClusterProps = {
  /** How many cards are Hard, Tricky, Good and Easy. All zero draws a closed lilac. */
  counts: StageCounts;
  /** Any number. The same one always draws the same lilac, so use deckSeed(deck.id). */
  seed?: number;
  /** The small one for Home, or the large one for the deck's own page. */
  shape?: keyof typeof shapes;
  /** Only when no text beside it says the same. */
  label?: string;
  className?: string;
};

/** The small flowers of a lilac, for inside an <svg>. */
export function Florets({ seed, counts, shape }: { seed: number; counts: StageCounts; shape: keyof typeof shapes }) {
  return florets(seed, counts, shape).map((f, i) => (
    <g key={i} transform={f.transform} className={f.stage ? fill[f.stage] : "fill-surface"}>
      <path d={flower} className="opacity-28" />
      {f.stage && <path d={petals.slice(0, openPetals[f.stage]).join("")} />}
      <circle r="2.8" className="fill-eye" />
    </g>
  ));
}

export function LilacCluster({ counts, seed = 1, shape = "card", label, className = "h-[210px] w-full" }: LilacClusterProps) {
  const { width, height } = shapes[shape];
  const svg = (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={`block shrink-0 ${className}`}>
      <Florets seed={seed} counts={counts} shape={shape} />
    </svg>
  );
  return label ? <AccessibleIcon.Root label={label}>{svg}</AccessibleIcon.Root> : svg;
}
