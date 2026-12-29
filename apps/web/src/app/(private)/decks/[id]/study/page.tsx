import { notFound } from "next/navigation";
import { getStudyCards } from "../../../../../cards";
import { requireUser } from "../../../../../current-user";
import { Study } from "./study";

export default async function StudyPage({ params }: PageProps<"/decks/[id]/study">) {
  const user = await requireUser();
  const deck = (await getStudyCards(user.id, (await params).id)) ?? notFound();
  return <Study deck={deck} timeZone={user.timeZone} />;
}
