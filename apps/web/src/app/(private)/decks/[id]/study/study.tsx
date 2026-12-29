"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { getStudyCards } from "../../../../../cards";
import { Button, Flashcard, Notice, RatingButtons, SessionTrack, StudyHeader, studyWordId, type Stage } from "../../../../../components";
import { nextReview } from "../../../../../schedule";
import { saveRating } from "../../../actions";

type StudyProps = {
  deck: NonNullable<Awaited<ReturnType<typeof getStudyCards>>>;
  /** The one the server uses, so the buttons show the same days. */
  timeZone: string;
};

const dayCount = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function Study({ deck, timeZone }: StudyProps) {
  const [cards, setCards] = useState(deck.cards); // The cards it started with, also when the page refreshes after a rating.
  const [finished, setFinished] = useState(0);
  const [shownOn, setShownOn] = useState<string>(); // The day the answer was shown, or undefined before that.
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<Stage>(); // The rating that wasn't saved.
  const [skipped, setSkipped] = useState(false);
  const deckHref = `/decks/${deck.id}`;
  const card = cards[finished];
  if (!card) return <SessionOver name={deck.name} deckHref={deckHref} />;

  async function rate(rating: Stage) {
    if (saving) return;
    setSaving(true);
    try {
      const counts = await saveRating(card.id, card.lastReviewedOn, rating);
      // shortcut: a refusal after a failed try means that try was saved and only its answer got lost. It's wrong if another tab rated the card, but only on this page, because the server counts each rating once. Give each try an id if this page's XP has to be exact.
      const saved = counts ? rating : failed;
      setCards(saved ? cards.map((c) => (c === card ? { ...c, stage: saved } : c)) : cards.filter((c) => c !== card));
      if (saved) setFinished(finished + 1);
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

function SessionOver({ name, deckHref }: { name: string; deckHref: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus(), []);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <div role="status" className="flex max-w-[420px] flex-col gap-4">
        <h1 className="font-display text-title-name">No cards left</h1>
        <p className="wrap-anywhere">You&apos;re done with “{name}” for now.</p>
      </div>
      <Button asChild className="mt-2"><Link ref={link} href={deckHref}>Back to deck</Link></Button>
    </main>
  );
}
