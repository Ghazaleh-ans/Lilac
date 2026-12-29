"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { texts } from ".";
import type { Language } from "./languages";

const Current = createContext<Language>("en");

// shortcut: every page loads the texts of all languages, load only the current one when there are many.
export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <Current value={language}>{children}</Current>;
}

/** Lilac's texts in the page's language, for components in the browser. The server has getTexts(). */
export const useTexts = () => texts[useContext(Current)];

export const useLanguage = () => useContext(Current);

/** useState for messages that are already written, such as an error. They go away when the language changes, so none stays in the old one. */
export function useMessages<T>(none: T) {
  const language = useLanguage();
  const [said, setSaid] = useState({ language, messages: none });
  const say = useCallback((messages: T) => setSaid({ language, messages }), [language]);
  return [said.language === language ? said.messages : none, say] as const;
}
