"use client";

import { Button } from "../components";
import { useTexts } from "../texts/use-texts";

export default function ErrorPage() {
  const t = useTexts();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-8 text-center">
      <h1 className="font-display text-title-name">{t.problem.failed}</h1>
      <p>{t.problem.failedText}</p>
      <Button className="mt-2" onClick={() => location.reload()}>{t.tryAgain}</Button>
    </main>
  );
}
