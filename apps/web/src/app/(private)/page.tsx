import { AppHeader, Button, DailyFlower, DeckCard, NewDeckDialog, StagePill, StartStudying, TodayPanel, WeekStrip, deckSeed, stages } from "../../components";
import { getLanguage, getTexts } from "../../current-language";
import { requireUser } from "../../current-user";
import { getHome } from "../../rewards";
import { weekday } from "../../texts/languages";
import { LanguageChoice } from "../language-choice";
import { createDeck } from "./actions";
import { LogOutButton } from "./log-out-button";

export default async function HomePage() {
  const { id, name } = await requireUser();
  const t = await getTexts();
  const language = await getLanguage();
  const { decks, ready, counts, level, xp, needed, done, goal, week, streak } = await getHome(id);
  const luckyDays = week.filter((d) => d.lucky).map((d) => weekday(language, d.day, "long"));
  const progress = (
    <>
      {goal > 0 && <DailyFlower done={done} goal={goal} className="size-30 wide:size-42" />}
      <div className="flex w-full max-w-[400px] flex-col gap-2">
        <WeekStrip days={week.map((d) => ({ ...d, day: weekday(language, d.day, "short") }))} />
        <p className="text-center text-small text-balance">
          <strong>{t.days(streak)} {t.progress.inARow(streak)}{luckyDays.length > 0 && "."}</strong>
          {luckyDays.length > 0 && ` ${t.home.luckyDays(luckyDays)}`}
        </p>
      </div>
    </>
  );
  return (
    <main className="mx-auto flex max-w-app flex-col gap-8 px-4 pt-6 pb-8 wide:px-10 wide:pb-12">
      <LanguageChoice className="-mb-3 flex justify-end wide:absolute wide:top-4 wide:right-4" />
      <AppHeader name={name} level={level} xp={xp} needed={needed} profileHref="/profile"><LogOutButton /></AppHeader>
      {ready ? (
        <TodayPanel progress={progress} title={t.home.ready(ready)} text={t.home.readyText}>
          <div className="flex flex-wrap gap-2">
            {stages.map((stage, i) => <StagePill key={stage} stage={stage} count={counts[i]} />)}
          </div>
          <StartStudying decks={decks.filter((deck) => deck.ready).map(({ name, color, ready, id }) => ({ name, color, ready, href: `/decks/${id}/study` }))} />
        </TodayPanel>
      ) : !decks.length ? (
        <TodayPanel progress={progress} title={t.home.noDecks} text={t.home.noDecksText} />
      ) : decks.every((deck) => deck.counts.every((n) => !n)) ? (
        <TodayPanel progress={progress} title={t.home.noCards} text={t.home.noCardsText} />
      ) : (
        <TodayPanel progress={progress} title={t.home.finished} text={t.home.finishedText} />
      )}
      <section aria-labelledby="your-decks" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="your-decks" className="font-display text-title-section">{t.home.yourDecks}</h2>
          <NewDeckDialog trigger={<Button kind="second">{t.deck.new}</Button>} onCreate={createDeck} />
        </div>
        <div className="grid gap-4 wide:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {decks.map((deck) => (
            <DeckCard key={deck.id} name={deck.name} color={deck.color} counts={deck.counts} ready={deck.ready} href={`/decks/${deck.id}`} seed={deckSeed(deck.id)} />
          ))}
        </div>
      </section>
    </main>
  );
}
