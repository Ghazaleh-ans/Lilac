"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { FormError, GlobeIcon, SelectField } from "../components";
import { languageNames, languages, type Language } from "../texts/languages";
import { useLanguage, useTexts } from "../texts/use-texts";
import { chooseLanguage } from "./language-actions";

const options = languages.map((language) => ({ value: language, label: languageNames[language], lang: language }));

export function LanguageChoice() {
  const t = useTexts();
  const [language, setLanguage] = useOptimistic<string>(useLanguage()); // Goes back to the saved one when saving fails.
  const [failed, setFailed] = useState(false);
  const choices = useRef(0);
  const choose = (next: string) => {
    const choice = ++choices.current;
    setFailed(false);
    startTransition(async () => {
      setLanguage(next);
      await chooseLanguage(next as Language).catch(() => choice === choices.current && setFailed(true)); // Not for an older choice.
    });
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <SelectField look="dark-pill" icon={<GlobeIcon size={18} width={2} />} label={t.language} options={options} value={language} onValueChange={choose} />
      {failed && <div className="rounded-md bg-error-soft px-4 py-3"><FormError>{t.accountErrors.notWorked}</FormError></div>}
    </div>
  );
}
