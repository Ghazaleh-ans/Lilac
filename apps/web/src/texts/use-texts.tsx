"use client";

import { Direction } from "radix-ui";
import { createContext, useContext, type ReactNode } from "react";
import { texts } from ".";
import { directionOf, type Language } from "./languages";

const Current = createContext<Language>("en");

// shortcut: every page loads the texts of all languages, load only the current one when there are many.
export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  // The direction is for the arrow keys in Radix's menus, tabs and choices.
  return <Current value={language}><Direction.Provider dir={directionOf(language)}>{children}</Direction.Provider></Current>;
}

/** Lilac's texts in the page's language, for components in the browser. The server has getTexts(). */
export const useTexts = () => texts[useContext(Current)];

export const useLanguage = () => useContext(Current);
