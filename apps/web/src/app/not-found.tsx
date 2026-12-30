import Link from "next/link";
import { Button } from "../components";
import { getTexts } from "../current-language";

export default async function NotFound() {
  const t = await getTexts();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <h1 className="font-display text-title-name">{t.problem.notFound}</h1>
      <p>{t.problem.notFoundText}</p>
      <Button asChild className="mt-2"><Link href="/">{t.account.openLilac}</Link></Button>
    </main>
  );
}
