"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { FormError, GlobeIcon, SelectField } from "../components";
import { languageNames, languages, type Language } from "../texts/languages";
import { useLanguage, useTexts } from "../texts/use-texts";
import { chooseLanguage } from "./language-actions";

const options = languages.map((language) => ({ value: language, label: languageNames[language], lang: language }));

/** "pill" is for the light pages, Log in and Sign up. */
export function LanguageChoice({ look }: { look: "pill" | "dark-pill" }) {
  const t = useTexts();
  const [language, setLanguage] = useOptimistic(useLanguage()); // Goes back to the saved one when saving fails.
  const [failed, setFailed] = useState(false);
  const choices = useRef(0);
  const choose = (chosen: string) => {
    const next = chosen as Language;
    const choice = ++choices.current;
    setFailed(false);
    startTransition(async () => {
      setLanguage(next);
      await chooseLanguage(next).catch(() => choice === choices.current && setFailed(true)); // Not for an older choice.
    });
  };
  return (
    <div className={`flex flex-col gap-2 ${look === "pill" ? "items-end" : "items-center"}`}>
      <SelectField
        look={look}
        icon={<GlobeIcon size={18} width={2} className={look === "pill" ? "text-link" : undefined} />}
        label={t.language}
        options={options}
        value={language}
        onValueChange={choose}
        shown={look === "pill" ? <><span className="max-wide:hidden">{languageNames[language]}</span><span className="uppercase wide:hidden">{language.slice(0, 2)}</span></> : undefined}
      />
      {failed && <div className="rounded-md bg-error-soft px-4 py-3"><FormError>{t.accountErrors.notWorked}</FormError></div>}
    </div>
  );
}
