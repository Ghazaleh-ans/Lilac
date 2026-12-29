import { notFound } from "next/navigation";
import { BackLink, DeckPanel, EmptyDeck, cardCount, deckSeed } from "../../../../components";
import { requireUser } from "../../../../current-user";
import { getDeck } from "../../../../decks";

export default async function DeckPage({ params }: PageProps<"/decks/[id]">) {
  const user = await requireUser();
  const deck = (await getDeck(user.id, (await params).id)) ?? notFound();
  const addHref = `/decks/${deck.id}/add`;
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-1 px-4 pt-2 pb-8 wide:gap-3 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">All decks</BackLink>
      <div className="flex w-full flex-col gap-7 wide:flex-row wide:items-start wide:gap-8">
        <DeckPanel name={deck.name} color={deck.color} counts={deck.counts} seed={deckSeed(deck.id)} editHref={`/decks/${deck.id}/edit`} addHref={deck.cards ? addHref : undefined}>
          {deck.cards ? `${cardCount(deck.cards)}, ${deck.wordsADay} words a day` : "No cards yet"}
        </DeckPanel>
        {!deck.cards && <div className="flex-1"><EmptyDeck addHref={addHref} importHref={`${addHref}?tab=csv`} /></div>}
      </div>
    </main>
  );
}
