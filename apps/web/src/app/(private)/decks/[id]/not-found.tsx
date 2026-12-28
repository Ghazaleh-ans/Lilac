import { BackLink } from "../../../../components";

// The same for a deck of someone else, so it doesn't show which decks exist.
export default function DeckNotFound() {
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-3 px-4 pt-2 pb-8 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">All decks</BackLink>
      <h1 className="font-display text-title-panel">Deck not found</h1>
      <p>It may be deleted, or it belongs to another account.</p>
    </main>
  );
}
