import { BackLink } from "../../../../components";
import { getTexts } from "../../../../current-language";

// The same for a deck of someone else, so it doesn't show which decks exist.
export default async function DeckNotFound() {
  const t = await getTexts();
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-3 px-4 pt-2 pb-8 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">{t.deck.all}</BackLink>
      <h1 className="font-display text-title-panel">{t.deck.notFound}</h1>
      <p>{t.deck.notFoundText}</p>
    </main>
  );
}
