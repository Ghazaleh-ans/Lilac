import { headers } from "next/headers";
import { auth } from "../../../auth";
import { BackLink, LevelBar, ProfileCard, ProfileStats } from "../../../components";
import { getTexts } from "../../../current-language";
import { requireUser } from "../../../current-user";
import { getHome } from "../../../rewards";
import { LanguageChoice } from "../../language-choice";
import { saveName } from "../actions";
import { DeleteAccount } from "./delete-account";
import { DailyGoal } from "./edit-profile";

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const { id, name, email, dailyGoal } = await requireUser();
  const t = await getTexts();
  const { delete: token } = await searchParams; // From the link in the email.
  const logins = await auth.api.listUserAccounts({ headers: await headers() });
  const { decks, level, xp, needed, streak, lucky } = await getHome(id);
  const words = decks.flatMap((deck) => deck.counts).reduce((a, b) => a + b, 0);
  const known = decks.reduce((sum, { counts }) => sum + counts[2] + counts[3], 0);
  return (
    <main className="mx-auto flex max-w-page flex-col items-start gap-3 px-4 pt-2 pb-8 wide:px-10 wide:pt-5 wide:pb-12">
      <BackLink href="/">{t.home.title}</BackLink>
      <div className="flex w-full flex-col gap-7 wide:flex-row wide:gap-10">
        <ProfileCard name={name} email={email} onSave={saveName}><LanguageChoice look="dark-pill" /></ProfileCard>
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <h2 className="font-display text-title-section">{t.profile.progress}</h2>
          <LevelBar look="panel" level={level} xp={xp} needed={needed} />
          <ProfileStats streak={streak} lucky={lucky} known={known} words={words} />
          <DailyGoal saved={dailyGoal} />
          <DeleteAccount hasPassword={logins.some((login) => login.providerId === "credential")} token={typeof token === "string" ? token : undefined} />
        </div>
      </div>
    </main>
  );
}
