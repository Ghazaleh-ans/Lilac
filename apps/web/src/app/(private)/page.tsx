import { AppHeader, Button, DailyFlower, DeckCard, NewDeckDialog, StagePill, StartStudying, TodayPanel, WeekStrip, cardCount, deckSeed, stages } from "../../components";
import { requireUser } from "../../current-user";
import { getHome } from "../../rewards";
import { createDeck } from "./actions";
import { LogOutButton } from "./log-out-button";

export default async function HomePage() {
  const { id, name } = await requireUser();
  const { decks, ready, counts, level, xp, needed, done, goal, week, streak } = await getHome(id);
  const luckyDays = week.filter((d) => d.lucky).map((d) => `${d.day}'s`);
  const progress = (
    <>
      {goal > 0 && <DailyFlower done={done} goal={goal} className="size-30 wide:size-42" />}
      <div className="flex w-full max-w-[400px] flex-col gap-2">
        <WeekStrip days={week} />
        <p className="text-center text-small text-balance">
          <strong>{streak} {streak === 1 ? "day" : "days"} in a row{luckyDays.length > 0 && "."}</strong>
          {luckyDays.length > 0 && ` ${new Intl.ListFormat("en").format(luckyDays)} ${luckyDays.length === 1 ? "flower has" : "flowers have"} five petals. Lucky!`}
        </p>
      </div>
    </>
  );
  return (
    <main className="mx-auto flex max-w-app flex-col gap-8 px-4 pt-6 pb-8 wide:px-10 wide:pb-12">
      <AppHeader name={name} level={level} xp={xp} needed={needed} profileHref="/profile"><LogOutButton /></AppHeader>
      {ready ? (
        <TodayPanel progress={progress} title={`${cardCount(ready)} ${ready === 1 ? "is" : "are"} ready for you`} text="The hard ones come first, while you're fresh. Easy ones wait until the end.">
          <div className="flex flex-wrap gap-2">
            {stages.map((stage, i) => <StagePill key={stage} stage={stage} count={counts[i]} />)}
          </div>
          <StartStudying decks={decks.filter((deck) => deck.ready).map(({ name, color, ready, id }) => ({ name, color, ready, href: `/decks/${id}/study` }))} />
        </TodayPanel>
      ) : !decks.length ? (
        <TodayPanel progress={progress} title="Make your first deck" text="Choose “New deck”, and give it a name and a color. Then you can add your words." />
      ) : decks.every((deck) => deck.counts.every((n) => !n)) ? (
        <TodayPanel progress={progress} title="Add your first cards" text="There is nothing to study yet. Open a deck to add cards." />
      ) : (
        <TodayPanel progress={progress} title="Finished for today" text="No cards are left for today. Each word comes back on the day you should see it again." />
      )}
      <section aria-labelledby="your-decks" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="your-decks" className="font-display text-title-section">Your decks</h2>
          <NewDeckDialog trigger={<Button kind="second">New deck</Button>} onCreate={createDeck} />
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
