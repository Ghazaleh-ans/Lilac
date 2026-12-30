"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useTexts } from "../texts/use-texts";
import { focusRing } from "./focus";
import { Florets, PlainFlower, StageFlower, petals } from "./flowers";
import { stages } from "./florets";

export type AccountPageProps = {
  /** LoginArt or SignupArt. */
  art: ReactNode;
  title: string;
  /** The line under the title. */
  intro?: string;
  /** The form, or a button. */
  children: ReactNode;
  /** The way to the other page: "New here?" and "Create an account". Give all three or none. */
  question?: string;
  link?: string;
  href?: string;
  /** Above the form, at the end of the line, such as the languages. */
  corner?: ReactNode;
};

export function AccountPage({ art, title, intro, children, question, link, href, corner }: AccountPageProps) {
  return (
    <div className="flex min-h-dvh flex-col text-ink wide:flex-row">
      {art}
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-6 wide:p-12">
        {corner && <div className="self-end">{corner}</div>}
        <div className="m-auto flex w-full max-w-form flex-col gap-7">
          <div className="flex items-center gap-2">
            <PlainFlower />
            <span className="font-display text-logo">Lilac</span>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-title-panel">{title}</h1>
            {intro && <p className="text-muted">{intro}</p>}
          </div>
          {children}
          {href && <p className="text-muted">{question} <Link href={href} className={`rounded-sm font-bold text-link underline ${focusRing}`}>{link}</Link></p>}
        </div>
      </main>
    </div>
  );
}

export function LoginArt() {
  const t = useTexts();
  return (
    <section data-ground="dark" className="flex min-w-0 flex-col overflow-hidden bg-deep text-on-deep wide:flex-[1.25]">
      {/* On a phone, only the bottom of the drawing shows. */}
      <div className="relative flex h-34 items-end overflow-hidden wide:h-auto wide:flex-1">
        <svg viewBox="0 0 700 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label={t.account.mottoArt} className="block w-full shrink-0 wide:absolute wide:inset-0 wide:h-full">
          <g transform="translate(700 60) rotate(68) translate(-204 0)"><Florets seed={1} counts={[28, 54, 63, 34]} shape="login" /></g>
        </svg>
      </div>
      <div className="flex flex-col gap-6 px-6 pt-1 pb-6 wide:px-14 wide:pt-4 wide:pb-14">
        <p className="max-w-[560px] font-display text-display-art text-balance max-wide:text-[28px]">{t.account.motto}</p>
        <div className="hidden flex-wrap gap-6 wide:flex">
          {stages.map((stage) => (
            <div key={stage} className="flex items-center gap-2 font-semibold"><StageFlower stage={stage} size={28} />{t.stages[stage]}</div>
          ))}
        </div>
      </div>
    </section>
  );
}

// The middle of each petal, and when a new card with that rating comes back.
const firstReviews = [
  { x: 0, y: -11, days: 1, petal: "fill-stage-hard", text: "fill-on-deep" },
  { x: 11, y: -0.3, days: 1, petal: "fill-stage-tricky", text: "fill-ink" },
  { x: 0, y: 10.7, days: 2, petal: "fill-stage-good", text: "fill-ink" },
  { x: -11, y: -0.3, days: 5, petal: "fill-stage-easy", text: "fill-ink" },
];

export function SignupArt() {
  const t = useTexts();
  return (
    <section data-ground="dark" className="flex min-w-0 flex-col gap-6 bg-deck-berry p-6 text-on-deep wide:order-last wide:flex-[1.25] wide:px-14 wide:pt-12 wide:pb-14">
      <div className="relative hidden flex-1 wide:block">
        <svg viewBox="-19 -19 38 38" role="img" aria-label={t.account.promiseArt} textAnchor="middle" className="absolute inset-0 size-full">
          {firstReviews.map(({ x, y, days, petal, text }, i) => (
            <g key={stages[i]}>
              <path d={petals[i]} className={petal} />
              <text x={x} y={y} className={`text-[2px] font-bold ${text}`}>{t.stages[stages[i]]}</text>
              <text x={x} y={y + 2.1} className={`text-[1.35px] font-semibold ${text}`}>{t.days(days)}</text>
            </g>
          ))}
          <circle r="2" className="fill-eye" />
        </svg>
      </div>
      <p className="max-w-[560px] font-display text-[22px] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance wide:text-[40px]">{t.account.promise}</p>
    </section>
  );
}
