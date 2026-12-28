import { notFound } from "next/navigation";
import { requireUser } from "../../../../../current-user";
import { listDecks } from "../../../../../decks";
import { AddCards } from "./add-cards";

export default async function AddCardsPage({ params }: PageProps<"/decks/[id]/add">) {
  const user = await requireUser();
  const { id } = await params;
  const decks = await listDecks(user.id);
  if (!decks.some((deck) => deck.id === id)) notFound();
  return <AddCards openedFrom={id} decks={decks.map((deck) => ({ value: deck.id, label: deck.name }))} />;
}
