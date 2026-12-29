"use client";

import { startTransition, useOptimistic, useState } from "react";
import { FormError, SelectField } from "../components";
import { languageNames, languages, type Language } from "../texts/languages";
import { useLanguage, useTexts } from "../texts/use-texts";
import { chooseLanguage } from "./language-actions";

const options = languages.map((language) => ({ value: language, label: languageNames[language], lang: language }));

export function LanguageChoice() {
  const t = useTexts();
  const [language, setLanguage] = useOptimistic<string>(useLanguage()); // Goes back to the saved one when saving fails.
  const [failed, setFailed] = useState(false);
  const choose = (next: string) => {
    setFailed(false);
    startTransition(async () => {
      setLanguage(next);
      await chooseLanguage(next as Language).catch(() => setFailed(true));
    });
  };
  return (
    <div className="flex flex-col gap-2">
      <SelectField label={t.language} options={options} value={language} onValueChange={choose} />
      <FormError>{failed && t.accountErrors.notWorked}</FormError>
    </div>
  );
}
