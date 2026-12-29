import { Button, DeckCard, NewDeckDialog, PlainFlower, StagePill, StartStudying, TodayPanel, cardCount, deckSeed, stages } from "../../components";
import { requireUser } from "../../current-user";
import { listDecks, readyInAll } from "../../decks";
import { createDeck } from "./actions";
import { LogOutButton } from "./log-out-button";

export default async function HomePage() {
  const { id, name } = await requireUser();
  const decks = await listDecks(id);
  const { ready, counts } = readyInAll(decks);
  return (
    <main className="mx-auto flex max-w-app flex-col gap-8 px-4 pt-6 pb-8 wide:px-10 wide:pb-12">
      <div className="flex flex-col items-start gap-6">
        <PlainFlower size={64} />
        <h1 className="font-display text-title-page wrap-anywhere">Hi, {name}</h1>
        <LogOutButton />
      </div>
      {ready ? (
        <TodayPanel title={`${cardCount(ready)} ${ready === 1 ? "is" : "are"} ready for you`} text="The hard ones come first, while you're fresh. Easy ones wait until the end.">
          <div className="flex flex-wrap gap-2">
            {stages.map((stage, i) => <StagePill key={stage} stage={stage} count={counts[i]} />)}
          </div>
          <StartStudying decks={decks.filter((deck) => deck.ready).map(({ name, color, ready, id }) => ({ name, color, ready, href: `/decks/${id}/study` }))} />
        </TodayPanel>
      ) : !decks.length ? (
        <TodayPanel title="Make your first deck" text="Choose “New deck”, and give it a name and a color. Then you can add your words." />
      ) : decks.every((deck) => deck.counts.every((n) => !n)) ? (
        <TodayPanel title="Add your first cards" text="There is nothing to study yet. Open a deck to add cards." />
      ) : (
        <TodayPanel title="Finished for today" text="No cards are left for today. Each word comes back on the day you should see it again." />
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
