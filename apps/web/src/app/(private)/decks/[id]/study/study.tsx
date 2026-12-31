"use client";

import Link from "next/link";
import { useState } from "react";
import type { getStudyCards } from "../../../../../cards";
import { Bloom, Button, Flashcard, LevelUp, LuckyFlower, Notice, RatingButtons, SessionResult, SessionTrack, StartStudying, StudyHeader, bloomMessage, dailyPetals, focusFromTop, reachedLevel, stages, studyWordId, type Stage, type StageCounts } from "../../../../../components";
import { hasLuckyRun } from "../../../../../lucky-flower";
import { nextReview } from "../../../../../schedule";
import { isolate } from "../../../../../texts/languages";
import { useTexts } from "../../../../../texts/use-texts";
import { getProgress, saveRating } from "../../../actions";

type StudyProps = {
  deck: NonNullable<Awaited<ReturnType<typeof getStudyCards>>>;
  /** The person's, for the card of a new level. */
  name: string;
  /** The one the server uses, so the buttons show the same days. */
  timeZone: string;
  /** Lilac's own, from the settings. In development there is none. */
  address?: string;
};

type Progress = Awaited<ReturnType<typeof getProgress>>;

export function Study({ deck, name, timeZone, address }: StudyProps) {
  const t = useTexts();
  const [cards, setCards] = useState(deck.cards); // The cards it started with, also when the page refreshes after a rating.
  const [finished, setFinished] = useState(0);
  const [shownOn, setShownOn] = useState<string>(); // The day the answer was shown, or undefined before that.
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<Stage>(); // The rating that wasn't saved.
  const [skipped, setSkipped] = useState(false);
  const [lucky, setLucky] = useState(false); // One lucky flower at most in a session.
  const [progress, setProgress] = useState<Progress>(); // Only after the last card.
  const [seen, setSeen] = useState(false); // The message, before the results.
  const [celebrating, setCelebrating] = useState(false); // The new level, after the results.
  const deckHref = `/decks/${deck.id}`;
  const card = cards[finished];
  if (!card) {
    if (!progress) return <SessionOver name={deck.name} deckHref={deckHref} onRetry={finished ? loadResults : undefined} loading={saving} />;
    // Cards can be left, such as ones added in another tab.
    if (!seen && progress.decks.some((d) => d.id === deck.id && !d.ready)) {
      const [title, text] = bloomMessage(progress.today, t);
      return <main><Bloom deck={deck.name} title={title} onResults={() => setSeen(true)}>{text}</Bloom></main>;
    }
    if (celebrating) {
      const { decks, level, streak, lucky } = progress;
      return (
        <LevelUp name={name} level={level} streak={streak} lucky={lucky} known={decks.reduce((sum, { counts }) => sum + counts[2] + counts[3], 0)} link={address || location.origin}>
          <StartStudying again decks={decks} />
          <Button asChild kind="on-action" className="flex-[1_1_180px]"><Link href="/">{t.results.backToDecks}</Link></Button>
        </LevelUp>
      );
    }
    return <Results cards={cards.map((c) => c.stage)} progress={progress} lucky={lucky} onNext={reachedLevel(progress.xp, cards.length) ? () => setCelebrating(true) : undefined} />;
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
            <Notice action={<Button kind="text" className="-mx-2.5" onClick={() => rate(failed)}>{t.tryAgain}</Button>}>{t.study.notSaved}</Notice>
          ) : (
            <Notice>{t.study.skipped}</Notice>
          )}
        </div>
      )}
      {shownOn === undefined ? (
        <div data-ground="dark" className="mx-auto flex w-full max-w-study flex-col">
          {/* Swedish writes a date like 2027-01-31. */}
          <Button key={card.id} size="xl" autoFocus aria-describedby={studyWordId} onClick={() => setShownOn(new Date().toLocaleDateString("sv", { timeZone }))}>{t.study.show}</Button>
        </div>
      ) : (
        <RatingButtons next={(rating) => t.days(nextReview(card, rating, shownOn).days)} onRate={rate} saving={saving} />
      )}
    </main>
  );
}

/** For a session without any card to rate, and with onRetry for one whose results didn't load. */
function SessionOver({ name, deckHref, onRetry, loading }: { name: string; deckHref: string; onRetry?: () => void; loading: boolean }) {
  const t = useTexts();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <div role="status" className="flex max-w-[420px] flex-col gap-4">
        <h1 className="font-display text-title-name">{t.study.over}</h1>
        <p className="wrap-anywhere">{t.study.overText(isolate(name))}</p>
        {onRetry && <p>{t.study.noResults}</p>}
      </div>
      {onRetry && <Button autoFocus className="mt-2" loading={loading} onClick={onRetry}>{t.tryAgain}</Button>}
      <Button asChild kind={onRetry ? "outline" : "main"} className="mt-2"><Link ref={onRetry ? undefined : focusFromTop} href={deckHref}>{t.study.backToDeck}</Link></Button>
    </main>
  );
}

/** With onNext, a new level follows. */
function Results({ cards, progress, lucky, onNext }: { cards: Stage[]; progress: Progress; lucky: boolean; onNext?: () => void }) {
  const t = useTexts();
  const { level, xp, needed, done, goal, streak } = progress;
  return (
    <main data-ground="dark" className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-action px-5 py-8 text-on-deep wide:flex-row wide:gap-18 wide:px-14 wide:py-12">
      {lucky && <LuckyFlower look="found" className="size-45 wide:size-[min(460px,36vw)]" />}
      <div className={`flex w-full min-w-0 flex-col gap-7 ${lucky ? "max-w-[560px]" : "max-w-[600px]"}`}>
        <div id="results" className="flex flex-col gap-7">
          {lucky && (
            <div className="flex flex-col gap-3">
              <h1 className="font-display text-display-lucky text-balance max-wide:text-[42px]">{t.results.lucky}</h1>
              <p className="text-lead text-pretty">{t.results.luckyText}</p>
            </div>
          )}
          <SessionResult asTitle={!lucky} counts={stages.map((stage) => cards.filter((c) => c === stage).length) as StageCounts} />
          <ul className="flex flex-col gap-2 text-[17px]">
            <li><strong>{t.results.earned(cards.length * 5)}</strong>{t.results.xpLeft(needed - xp, level + 1)}</li>
            {goal > 0 && <li><strong>{t.of(done, goal)}</strong>{t.results.goal[dailyPetals(done, goal)](goal)}</li>}
            <li><strong>{t.days(streak)}</strong> {t.progress.inARow(streak)}</li>
          </ul>
        </div>
        {onNext ? (
          <Button ref={focusFromTop} kind="on-action" aria-describedby="results" onClick={onNext}>{t.results.next}</Button>
        ) : (
          <Button asChild kind="on-action"><Link ref={focusFromTop} aria-describedby="results" href="/">{t.results.backToDecks}</Link></Button>
        )}
      </div>
    </main>
  );
}
