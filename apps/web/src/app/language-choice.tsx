"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { FormError, LanguageMenu, type LanguageMenuProps } from "../components";
import type { Language } from "../texts/languages";
import { useLanguage, useTexts } from "../texts/use-texts";
import { chooseLanguage } from "./language-actions";

type LanguageChoiceProps = Pick<LanguageMenuProps, "look"> & {
  /** Its place on the page. It's in the top-right corner unless you say otherwise. */
  className?: string;
};

export function LanguageChoice({ look, className = "absolute top-4 right-4" }: LanguageChoiceProps) {
  const t = useTexts();
  const [language, setLanguage] = useOptimistic(useLanguage()); // Goes back to the saved one when saving fails.
  const [failed, setFailed] = useState(false);
  const choices = useRef(0);
  const choose = (next: Language) => {
    const choice = ++choices.current;
    setFailed(false);
    startTransition(async () => {
      setLanguage(next);
      await chooseLanguage(next).catch(() => choice === choices.current && setFailed(true)); // Not for an older choice.
    });
  };
  return (
    <div className={`z-10 ${className}`}>
      <div data-ground={look} className="relative">
        <LanguageMenu value={language} onValueChange={choose} look={look} />
        {failed && <div className="absolute top-full right-0 mt-2 w-60 rounded-md bg-error-soft px-4 py-3"><FormError>{t.accountErrors.notWorked}</FormError></div>}
      </div>
    </div>
  );
}
