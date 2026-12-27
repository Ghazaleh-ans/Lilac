import { PlainFlower } from "../../components";
import { requireUser } from "../../current-user";
import { LogOutButton } from "./log-out-button";

export default async function HomePage() {
  const { name } = await requireUser();
  return (
    <main className="mx-auto flex max-w-app flex-col items-start gap-6 p-6 wide:p-12">
      <PlainFlower size={64} />
      <h1 className="font-display text-title-page wrap-anywhere">Hi, {name}</h1>
      <LogOutButton />
    </main>
  );
}
