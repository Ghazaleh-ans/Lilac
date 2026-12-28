import Link from "next/link";
import type { ReactNode } from "react";
import { focusRing } from "./focus";
import { BoltIcon, CloseIcon } from "./icons";
import { stages, type Stage } from "./florets";
import { StageFlower, StagePill, stageName } from "./flowers";

export type FlashcardProps = {
  front: string;
  back: string;
  example?: string;
  translation?: string;
  stage: Stage;
  cardsLeft: number;
  /** The front stands alone until this is true. */
  revealed: boolean;
  /** Language of the front and the example, such as "de". */
  lang: string;
};

export function Flashcard({ front, back, example, translation, stage, cardsLeft, revealed, lang }: FlashcardProps) {
  return (
    <article className="mx-auto flex min-h-[340px] w-full max-w-study flex-col gap-4 rounded-3xl bg-surface p-5 text-ink wide:min-h-[380px] wide:px-8 wide:pt-7 wide:pb-9">
      <div className="flex items-center justify-between gap-3">
        <StagePill stage={stage} />
        <span className="text-label text-muted">{cardsLeft} {cardsLeft === 1 ? "card" : "cards"} left</span>
      </div>
      <p lang={lang} className="flex flex-1 items-center justify-center text-center font-display text-[40px] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance wrap-anywhere wide:text-[68px]">{front}</p>
      {revealed && (
        <div className="flex flex-col gap-2 border-t-2 border-haze pt-6 text-center text-lead text-balance">
          <p className="text-[26px] leading-[1.2] font-bold text-action wide:text-[34px]">{back}</p>
          {example && <p lang={lang}>{example}</p>}
          {translation && <p className="text-muted">{translation}</p>}
        </div>
      )}
    </article>
  );
}

export type CardPreviewProps = Pick<FlashcardProps, "front" | "back" | "example">;

/** Both sides of a card while it's being written. */
export function CardPreview({ front, back, example }: CardPreviewProps) {
  return (
    <section aria-label="Preview" className="flex min-h-[280px] flex-col rounded-3xl bg-deep p-6">
      <div className="flex flex-1 flex-col justify-center gap-2 rounded-xl bg-surface px-5 py-6 text-center text-ink wrap-anywhere">
        <p className="font-display text-[40px] leading-[1.1] font-extrabold tracking-[-0.02em] text-balance">{front}</p>
        <p className="mt-3 border-t-2 border-haze pt-4 text-[22px] font-bold text-action">{back}</p>
        {example && <p className="text-muted">{example}</p>}
      </div>
    </section>
  );
}

const edge: Record<Stage, string> = { hard: "border-stage-hard", tricky: "border-stage-tricky", good: "border-stage-good", easy: "border-stage-easy" };

export type RatingButtonsProps = {
  /** When this card comes back for each rating, such as "8 days". */
  next: Record<Stage, string>;
  onRate: (stage: Stage) => void;
};

export function RatingButtons({ next, onRate }: RatingButtonsProps) {
  return (
    <div role="group" aria-labelledby="rate-question" data-ground="dark" className="mx-auto w-full max-w-study text-on-deep">
      <p id="rate-question" className="mb-3 text-center font-semibold">How well did you remember it?</p>
      <div className="grid grid-cols-4 gap-2 wide:gap-4">
        {stages.map((stage) => (
          <button key={stage} type="button" onClick={() => onRate(stage)} className={`flex min-w-0 cursor-pointer flex-col items-center gap-0.5 rounded-xl border-2 bg-deep-raised px-1 py-3 text-button-lg ${edge[stage]} ${focusRing}`}>
            <StageFlower stage={stage} size={40} />
            {stageName[stage]}
            <span className="text-[14px] font-medium text-on-deep-muted">{next[stage]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export type SessionTrackProps = {
  /** Every card in study order, with the rating just given for finished ones. */
  cards: Stage[];
  /** How many are finished. The next one is the current card. */
  finished: number;
};

export function SessionTrack({ cards, finished }: SessionTrackProps) {
  return (
    <div role="img" aria-label={`${finished} of ${cards.length} cards finished`} className="flex flex-wrap items-center justify-center gap-0.5 wide:gap-2">
      {cards.map((stage, i) => (
        <span key={i} className={`grid size-8 place-items-center rounded-full wide:size-11 ${i === finished ? "bg-deep-current" : i > finished ? "opacity-(--card-waiting)" : ""}`}>
          <StageFlower stage={stage} size={28} />
        </span>
      ))}
    </div>
  );
}

export type StudyHeaderProps = {
  deck: ReactNode;
  xp: number;
  /** Where leaving the session goes. */
  leaveHref: string;
};

export function StudyHeader({ deck, xp, leaveHref }: StudyHeaderProps) {
  return (
    <header data-ground="dark" className="flex items-center gap-4 text-on-deep">
      <Link href={leaveHref} aria-label="Leave session" className={`-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full ${focusRing}`}><CloseIcon size={24} /></Link>
      <h1 className="flex-1 font-display text-title-card">{deck}</h1>
      <span className="flex shrink-0 items-center gap-2 font-bold"><BoltIcon />{xp} XP</span>
    </header>
  );
}
