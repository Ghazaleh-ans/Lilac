"use client";

import { Fragment } from "react";
import { Progress, Separator } from "radix-ui";
import { useTexts } from "../texts/use-texts";
import { stages, type Stage, type StageCounts } from "./florets";
import { LuckyFlower, PlainFlower, StageFlower, flower } from "./flowers";

export type LevelBarProps = {
  level: number;
  xp: number;
  /** The XP the next level needs. */
  needed: number;
  /** "small" for the header, "panel" for the profile. */
  look?: "small" | "panel";
};

export function LevelBar({ level, xp, needed, look = "small" }: LevelBarProps) {
  const t = useTexts();
  const small = look === "small";
  const bar = (
    <Progress.Root value={xp} max={needed} aria-valuetext={t.progress.xpOf(xp, needed)} aria-label={t.progress.xpTo(level + 1)} className={`overflow-hidden rounded-full ${small ? "h-2.5 w-9 bg-lavender wide:w-[140px]" : "h-4 w-full bg-surface"}`}>
      <Progress.Indicator className="h-full rounded-full bg-accent" style={{ width: `${(xp / needed) * 100}%` }} />
    </Progress.Root>
  );
  if (small)
    return (
      <div className="flex shrink-0 items-center gap-2.5">
        <strong className="whitespace-nowrap">{t.progress.level(level)}</strong>
        {bar}
        <span className="hidden text-small text-muted wide:inline">{t.progress.xpShort(xp, needed)}</span>
      </div>
    );
  return (
    <section aria-label={t.progress.levelTitle} className="flex flex-col gap-4 rounded-3xl bg-blush px-5 py-6 text-ink wide:px-8 wide:py-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="font-display text-title-page leading-none rtl:leading-tight">{t.progress.level(level)}</p>
        <p className="font-semibold">{t.progress.xpLeft(needed - xp, level + 1)}</p>
      </div>
      {bar}
    </section>
  );
}

const ground: Record<Stage, string> = { hard: "bg-stage-hard", tricky: "bg-stage-tricky", good: "bg-stage-good", easy: "bg-stage-easy" };

export type StageBarProps = {
  /** How many cards are Hard, Tricky, Good and Easy. */
  counts: StageCounts;
};

export function StageBar({ counts }: StageBarProps) {
  const t = useTexts();
  const all = counts.reduce((a, b) => a + b, 0);
  return (
    <section aria-label={t.progress.byStage} className="flex flex-col gap-5 rounded-3xl bg-deep p-5 text-on-deep wide:px-8 wide:py-7">
      <p className="font-display text-title-panel text-balance max-wide:text-[28px]">{t.progress.known(counts[2] + counts[3], all)}</p>
      <div className="flex gap-1">
        {stages.map((stage, i) => (
          <div key={stage} className="leading-[1.2]" style={{ flex: `${counts[i]} 1 0` }}>
            <div className={`mb-2.5 h-5 min-w-11 rounded-sm ${ground[stage]}`} />
            <StageFlower stage={stage} size={34} />
            <strong className="block font-display text-number">{t.num(counts[i])}</strong>
            <span className="pe-1 text-[15px]">{t.stages[stage]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export type ReviewsChartProps = {
  /** Seven days, today first. */
  days: { day: string; reviews: number }[];
};

export function ReviewsChart({ days }: ReviewsChartProps) {
  const t = useTexts();
  const most = Math.max(1, ...days.map((d) => d.reviews));
  return (
    <section className="rounded-3xl border border-lavender bg-surface px-6 py-5 text-ink">
      <h3 className="mb-3 font-bold">{t.progress.reviews}</h3>
      <div role="img" aria-label={days.map((d) => `${d.day} ${t.num(d.reviews)}`).join(t.comma)} className="grid grid-cols-7 gap-1 text-center wide:gap-2 text-[14px] leading-[1.4]">
        {days.map((d, i) => (
          <div key={d.day} className={i === 0 ? "font-bold" : ""}>
            <div className="mb-1 flex h-[104px] flex-col items-center justify-end border-b border-choice-line font-semibold">
              {t.num(d.reviews)}
              <div className="w-5.5 rounded-t-xs bg-accent" style={{ height: Math.round((d.reviews / most) * 76) }} />
            </div>
            {d.day}
          </div>
        ))}
      </div>
    </section>
  );
}

export type ProfileStatsProps = { streak: number; lucky: number; known: number; words: number };

export function ProfileStats({ streak, lucky, known, words }: ProfileStatsProps) {
  const t = useTexts();
  const items = [
    { art: <PlainFlower size={52} className="fill-action" />, big: t.days(streak), rest: t.progress.inARow(streak) },
    { art: <LuckyFlower size={52} />, big: t.progress.lucky(lucky), rest: t.progress.luckyFound },
    {
      art: (
        <svg width="52" height="52" viewBox="-26 -26 52 52" aria-hidden="true" className="shrink-0">
          <circle r="26" className="fill-deep" />
          <path d={flower} className="fill-stage-easy" />
          <circle r="3" className="fill-eye" />
        </svg>
      ),
      big: t.progress.words(known, words),
      rest: t.progress.wordsKnown(known),
    },
  ];
  return (
    <section aria-label={t.progress.statsTitle} className="rounded-3xl border border-lavender bg-surface px-6 py-2 text-ink">
      {items.map((it, i) => (
        <Fragment key={it.rest}>
          {i > 0 && <Separator.Root decorative className="h-px bg-haze" />}
          <div className="flex items-center gap-4.5 py-4.5">
            {it.art}
            <p className="leading-[1.3]"><strong className="block font-display text-[28px] leading-[1.15] font-extrabold">{it.big}</strong>{it.rest}</p>
          </div>
        </Fragment>
      ))}
    </section>
  );
}

export type SessionResultProps = {
  /** How many cards ended Hard, Tricky, Good and Easy. */
  counts: StageCounts;
  /** Without a lucky flower the line becomes the page's title. */
  asTitle?: boolean;
};

export function SessionResult({ counts, asTitle = false }: SessionResultProps) {
  const t = useTexts();
  const all = counts.reduce((a, b) => a + b, 0);
  const text = t.results.cards(all);
  return (
    <div className={`flex flex-col rounded-2xl bg-deep text-on-deep ${asTitle ? "gap-5 px-5 py-7 wide:gap-7 wide:p-10" : "gap-3.5 px-6 py-5"}`}>
      {asTitle ? <h1 className="text-center font-display text-title-panel text-balance max-wide:text-[28px]">{text}</h1> : <p className="font-semibold">{text}</p>}
      <div className="grid grid-cols-4 gap-2">
        {stages.map((stage, i) => (
          <div key={stage} className={`flex flex-col items-center leading-[1.2] ${asTitle ? "wide:[&>svg]:size-22" : ""}`}>
            <StageFlower stage={stage} size={asTitle ? 56 : 40} />
            <strong className={`font-display font-extrabold ${asTitle ? "text-[36px] wide:text-[48px]" : "text-[28px]"}`}>{t.num(counts[i])}</strong>
            <span className="text-[15px]">{t.stages[stage]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
