import { notFound } from "next/navigation";
import { listCards } from "../../../../../cards";
import { requireUser } from "../../../../../current-user";
import { getDeck } from "../../../../../decks";
import { EditDeck } from "./edit-deck";

export default async function EditDeckPage({ params }: PageProps<"/decks/[id]/edit">) {
  const user = await requireUser();
  const { id, name, wordsADay, counts } = (await getDeck(user.id, (await params).id)) ?? notFound();
  return <EditDeck id={id} name={name} wordsADay={wordsADay} cards={await listCards(user.id, id)} counts={counts} />;
}
