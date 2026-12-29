import { Button, DeckCard, NewDeckDialog, PlainFlower, deckSeed } from "../../components";
import { requireUser } from "../../current-user";
import { listDecks } from "../../decks";
import { createDeck } from "./actions";
import { LogOutButton } from "./log-out-button";

export default async function HomePage() {
  const { id, name } = await requireUser();
  const decks = await listDecks(id);
  return (
    <main className="mx-auto flex max-w-app flex-col gap-8 px-4 pt-6 pb-8 wide:px-10 wide:pb-12">
      <div className="flex flex-col items-start gap-6">
        <PlainFlower size={64} />
        <h1 className="font-display text-title-page wrap-anywhere">Hi, {name}</h1>
        <LogOutButton />
      </div>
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
