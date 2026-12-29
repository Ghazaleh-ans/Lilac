"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { FormError, GoalPicker, ProfileCard } from "../../../components";
import { useTexts } from "../../../texts/use-texts";
import { saveDailyGoal, saveName } from "../actions";

export function Details({ name, email }: { name: string; email: string }) {
  const t = useTexts();
  return <ProfileCard name={name} email={email} onSave={(next) => saveName(next).catch(() => t.accountErrors.notWorked)} />;
}

export function DailyGoal({ saved }: { saved: number }) {
  const t = useTexts();
  const [goal, setGoal] = useOptimistic(saved); // Goes back to the saved one when saving fails.
  const [result, setResult] = useState<"saved" | "failed">();
  const choices = useRef(0);
  const choose = (next: number) => {
    const choice = ++choices.current;
    setResult(undefined);
    startTransition(async () => {
      setGoal(next);
      const done = await saveDailyGoal(next).then(() => "saved" as const, () => "failed" as const);
      if (choice === choices.current) setResult(done); // A newer choice is still being saved.
    });
  };
  return (
    <div className="flex flex-col gap-2">
      <GoalPicker value={goal} onValueChange={choose} />
      <p role="status" className="min-h-6 text-small text-muted">{result === "saved" && t.profile.goalSaved}</p>
      <FormError>{result === "failed" && t.accountErrors.notWorked}</FormError>
    </div>
  );
}
