import { notFound } from "next/navigation";
import { BackLink, DailyFlower, DeckPanel, EmptyDeck, ReviewsChart, StageBar, deckSeed } from "../../../../components";
import { getLanguage, getTexts } from "../../../../current-language";
import { requireUser } from "../../../../current-user";
import { getDeck } from "../../../../decks";
import { weekday } from "../../../../texts/languages";
import { LanguageChoice } from "../../../language-choice";

export default async function DeckPage({ params }: PageProps<"/decks/[id]">) {
  const user = await requireUser();
  const deck = (await getDeck(user.id, (await params).id)) ?? notFound();
  const { practiced, ready } = deck;
  const t = await getTexts();
  const language = await getLanguage();
  const nameOf = (daysFromToday: number) => weekday(language, Date.parse(deck.today) + daysFromToday * 86_400_000, "short");
  const addHref = `/decks/${deck.id}/add`;
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-3 px-4 pt-2 pb-8 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">{t.deck.all}</BackLink>
      <LanguageChoice />
      <div className="flex w-full flex-col gap-7 wide:flex-row wide:items-start wide:gap-8">
        <DeckPanel name={deck.name} color={deck.color} counts={deck.counts} seed={deckSeed(deck.id)} editHref={`/decks/${deck.id}/edit`} addHref={deck.cards ? addHref : undefined} study={ready ? { href: `/decks/${deck.id}/study`, cards: ready } : undefined}>
          {deck.cards ? t.deck.size(deck.cards, deck.wordsADay) : t.deck.noCards}
        </DeckPanel>
        {deck.cards ? (
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <h2 className="font-display text-title-section">{t.deck.status}</h2>
            <StageBar counts={deck.counts} />
            <div className="flex flex-wrap gap-5">
              <section aria-label={t.today} className="flex flex-[1_1_260px] flex-col justify-center gap-4 rounded-3xl bg-blush p-6 text-ink">
                {practiced + ready > 0 && <DailyFlower done={practiced} goal={practiced + ready} size={104}>{t.deck.practiced}</DailyFlower>}
                {!ready && <p className="font-display text-title-card">{t.home.finished}</p>}
              </section>
              <div className="min-w-0 flex-[1.4_1_320px]">
                <ReviewsChart days={[{ day: t.today, reviews: ready }, ...deck.nextReviews.map((reviews, i) => ({ day: nameOf(i + 1), reviews }))]} />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1"><EmptyDeck addHref={addHref} importHref={`${addHref}?tab=csv`} /></div>
        )}
      </div>
    </main>
  );
}
