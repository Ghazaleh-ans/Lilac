"use client";

import { createContext, useContext, type ReactNode } from "react";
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
