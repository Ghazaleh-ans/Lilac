import { notFound } from "next/navigation";
import { BackLink, DeckPanel, EmptyDeck, deckSeed } from "../../../../components";
import { requireUser } from "../../../../current-user";
import { getDeck } from "../../../../decks";

// shortcut: every deck is shown as empty, until cards can be added (#13).
export default async function DeckPage({ params }: PageProps<"/decks/[id]">) {
  const user = await requireUser();
  const deck = (await getDeck(user.id, (await params).id)) ?? notFound();
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-1 px-4 pt-2 pb-8 wide:gap-3 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">All decks</BackLink>
      <div className="flex w-full flex-col gap-7 wide:flex-row wide:items-start wide:gap-8">
        <DeckPanel name={deck.name} color={deck.color} counts={[0, 0, 0, 0]} seed={deckSeed(deck.id)} editHref={`/decks/${deck.id}/edit`}>No cards yet</DeckPanel>
        <div className="flex-1"><EmptyDeck /></div>
      </div>
    </main>
  );
}
