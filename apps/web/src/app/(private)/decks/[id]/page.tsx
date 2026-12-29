import { notFound } from "next/navigation";
import { BackLink, DailyFlower, DeckPanel, EmptyDeck, ReviewsChart, StageBar, cardCount, deckSeed } from "../../../../components";
import { requireUser } from "../../../../current-user";
import { getDeck } from "../../../../decks";

export default async function DeckPage({ params }: PageProps<"/decks/[id]">) {
  const user = await requireUser();
  const deck = (await getDeck(user.id, (await params).id)) ?? notFound();
  const { practiced, ready } = deck;
  const weekday = (daysFromToday: number) =>
    new Date(Date.parse(deck.today) + daysFromToday * 86_400_000).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" });
  const addHref = `/decks/${deck.id}/add`;
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-1 px-4 pt-2 pb-8 wide:gap-3 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">All decks</BackLink>
      <div className="flex w-full flex-col gap-7 wide:flex-row wide:items-start wide:gap-8">
        <DeckPanel name={deck.name} color={deck.color} counts={deck.counts} seed={deckSeed(deck.id)} editHref={`/decks/${deck.id}/edit`} addHref={deck.cards ? addHref : undefined} study={ready ? { href: `/decks/${deck.id}/study`, cards: ready } : undefined}>
          {deck.cards ? `${cardCount(deck.cards)}, ${deck.wordsADay} words a day` : "No cards yet"}
        </DeckPanel>
        {deck.cards ? (
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <h2 className="font-display text-title-section">Your status</h2>
            <StageBar counts={deck.counts} />
            <div className="flex flex-wrap gap-5">
              <section aria-label="Today" className="flex flex-[1_1_260px] flex-col justify-center gap-4 rounded-3xl bg-blush p-6 text-ink">
                {practiced + ready > 0 && <DailyFlower done={practiced} goal={practiced + ready} size={104}>words practiced today</DailyFlower>}
                {!ready && <p className="font-display text-title-card">Finished for today</p>}
              </section>
              <div className="min-w-0 flex-[1.4_1_320px]">
                <ReviewsChart days={[{ day: "Today", reviews: ready }, ...deck.nextReviews.map((reviews, i) => ({ day: weekday(i + 1), reviews }))]} />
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
