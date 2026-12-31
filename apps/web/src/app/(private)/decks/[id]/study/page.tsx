import { notFound } from "next/navigation";
import { getStudyCards } from "../../../../../cards";
import { requireUser } from "../../../../../current-user";
import { Study } from "./study";

export default async function StudyPage({ params }: PageProps<"/decks/[id]/study">) {
  const user = await requireUser();
  const deck = (await getStudyCards(user.id, (await params).id)) ?? notFound();
  // Another time zone can have other cards today, so the session starts again.
  return <Study key={user.timeZone} deck={deck} name={user.name} timeZone={user.timeZone} address={process.env.BETTER_AUTH_URL} />;
}
