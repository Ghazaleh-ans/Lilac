"use client";

import Link from "next/link";
import { useState } from "react";
import type { getStudyCards } from "../../../../../cards";
import { Bloom, Button, Flashcard, LuckyFlower, Notice, RatingButtons, SessionResult, SessionTrack, StudyHeader, bloomMessage, dailyPetals, stages, studyWordId, type Stage, type StageCounts } from "../../../../../components";
import { hasLuckyRun } from "../../../../../lucky-flower";
import { nextReview } from "../../../../../schedule";
import { getProgress, saveRating } from "../../../actions";

type StudyProps = {
  deck: NonNullable<Awaited<ReturnType<typeof getStudyCards>>>;
  /** The one the server uses, so the buttons show the same days. */
  timeZone: string;
};

type Progress = Awaited<ReturnType<typeof getProgress>>;

const dayCount = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function Study({ deck, timeZone }: StudyProps) {
  const [cards, setCards] = useState(deck.cards); // The cards it started with, also when the page refreshes after a rating.
  const [finished, setFinished] = useState(0);
  const [shownOn, setShownOn] = useState<string>(); // The day the answer was shown, or undefined before that.
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<Stage>(); // The rating that wasn't saved.
  const [skipped, setSkipped] = useState(false);
  const [lucky, setLucky] = useState(false); // One lucky flower at most in a session.
  const [progress, setProgress] = useState<Progress>(); // Only after the last card.
  const [seen, setSeen] = useState(false); // The message, before the results.
  const deckHref = `/decks/${deck.id}`;
  const card = cards[finished];
  if (!card) {
    if (!progress) return <SessionOver name={deck.name} deckHref={deckHref} onRetry={finished ? loadResults : undefined} loading={saving} />;
    // Cards can be left, such as ones added in another tab.
    if (!seen && progress.decks.some((d) => d.id === deck.id && !d.ready)) {
      const [title, text] = bloomMessage(progress.today);
      return <main><Bloom deck={deck.name} title={title} onResults={() => setSeen(true)}>{text}</Bloom></main>;
    }
    return <Results cards={cards.map((c) => c.stage)} progress={progress} lucky={lucky} />;
  }

  // Apart from the ratings, which are already saved when this fails.
  async function loadResults() {
    setSaving(true);
    setProgress(await getProgress().catch(() => undefined));
    setSaving(false);
  }

  async function rate(rating: Stage) {
    if (saving) return;
    setSaving(true);
    try {
      const completesRun = (last: Stage) => hasLuckyRun([...cards.slice(0, finished).map((c) => c.stage), last]);
      const counted = await saveRating(card.id, card.lastReviewedOn, rating, !lucky && completesRun(rating));
      // shortcut: a refusal after a failed try means that try was saved and only its answer got lost. It's wrong if another tab rated the card, but only on this page, because the server counts each rating once. A lost answer of a run over midnight can also show a lucky flower that the server refused. Give each try an id if this page has to be exact.
      const saved = counted ? rating : failed;
      const rated = saved ? finished + 1 : finished;
      const nextCards = saved ? cards.map((c) => (c === card ? { ...c, stage: saved } : c)) : cards.filter((c) => c !== card);
      // Before the card goes away, so the results follow it straight away.
      if (rated && rated === nextCards.length) await loadResults();
      setCards(nextCards);
      setLucky(lucky || (counted ? counted.lucky : failed !== undefined && completesRun(failed)));
      setFinished(rated);
      setSkipped(!saved);
      setFailed(undefined);
      setShownOn(undefined);
    } catch {
      setFailed(rating);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col gap-4 bg-deep px-4 pt-3 pb-4 wide:gap-6 wide:px-10 wide:py-6">
      <StudyHeader deck={deck.name} xp={finished * 5} leaveHref={deckHref} />
      <SessionTrack cards={cards.map((c) => c.stage)} finished={finished} />
      <Flashcard front={card.front} back={card.back} example={card.example ?? undefined} stage={card.stage} cardsLeft={cards.length - finished} revealed={shownOn !== undefined} />
      {(failed || skipped) && (
        <div role="alert" className="mx-auto w-full max-w-study">
          {failed ? (
            <Notice action={<Button kind="text" className="-mx-2.5" onClick={() => rate(failed)}>Try again</Button>}>We can&apos;t tell if your rating was saved. Check your connection.</Notice>
          ) : (
            <Notice>The last card was already rated or deleted, so we skipped it.</Notice>
          )}
        </div>
      )}
      {shownOn === undefined ? (
        <div data-ground="dark" className="mx-auto flex w-full max-w-study flex-col">
          {/* Swedish writes a date like 2027-01-31. */}
          <Button key={card.id} size="xl" autoFocus aria-describedby={studyWordId} onClick={() => setShownOn(new Date().toLocaleDateString("sv", { timeZone }))}>Show answer</Button>
        </div>
      ) : (
        <RatingButtons next={(rating) => dayCount(nextReview(card, rating, shownOn).days)} onRate={rate} saving={saving} />
      )}
    </main>
  );
}

// Outside the components, so React calls it only when the page appears. On a small phone the link is below the screen, but the page starts at its top.
const focus = (link: HTMLAnchorElement | null) => {
  link?.focus({ preventScroll: true });
  if (link) scrollTo(0, 0);
};

/** For a session without any card to rate, and with onRetry for one whose results didn't load. */
function SessionOver({ name, deckHref, onRetry, loading }: { name: string; deckHref: string; onRetry?: () => void; loading: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <div role="status" className="flex max-w-[420px] flex-col gap-4">
        <h1 className="font-display text-title-name">No cards left</h1>
        <p className="wrap-anywhere">You&apos;re done with “{name}” for now.</p>
        {onRetry && <p>Your ratings are saved, but your results didn&apos;t load. Check your connection and try again.</p>}
      </div>
      {onRetry && <Button autoFocus className="mt-2" loading={loading} onClick={onRetry}>Try again</Button>}
      <Button asChild kind={onRetry ? "outline" : "main"} className="mt-2"><Link ref={onRetry ? undefined : focus} href={deckHref}>Back to deck</Link></Button>
    </main>
  );
}

const petalsOpen = ["no petals are", "one petal is", "two petals are", "three petals are", "all four petals are"];

function Results({ cards, progress, lucky }: { cards: Stage[]; progress: Progress; lucky: boolean }) {
  const { level, xp, needed, done, goal, streak } = progress;
  return (
    <main data-ground="dark" className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-action px-5 py-8 text-on-deep wide:flex-row wide:gap-18 wide:px-14 wide:py-12">
      {lucky && <LuckyFlower look="found" className="size-45 wide:size-[min(460px,36vw)]" />}
      <div className={`flex w-full min-w-0 flex-col gap-7 ${lucky ? "max-w-[560px]" : "max-w-[600px]"}`}>
        <div id="results" className="flex flex-col gap-7">
          {lucky && (
            <div className="flex flex-col gap-3">
              <h1 className="font-display text-display-lucky text-balance max-wide:text-[42px]">You found a lucky flower</h1>
              <p className="text-lead text-pretty">Lilacs have four petals. A rare one grows five, and it turns up when you go 8 cards in a row without a Hard.</p>
            </div>
          )}
          <SessionResult asTitle={!lucky} counts={stages.map((stage) => cards.filter((c) => c === stage).length) as StageCounts} />
          <ul className="flex flex-col gap-2 text-[17px]">
            <li><strong>+{cards.length * 5} XP</strong>, {needed - xp} to go until level {level + 1}</li>
            {goal > 0 && <li><strong>{done} of {goal}</strong> cards today, so {petalsOpen[dailyPetals(done, goal)]} open</li>}
            <li><strong>{dayCount(streak)}</strong> in a row</li>
          </ul>
        </div>
        <Button asChild kind="on-action"><Link ref={focus} aria-describedby="results" href="/">Back to decks</Link></Button>
      </div>
    </main>
  );
}
