import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree, Vazirmatn } from "next/font/google";
import type { ReactNode } from "react";
import { getLanguage, getTexts } from "../current-language";
import { directionOf } from "../texts/languages";
import { LanguageProvider } from "../texts/use-texts";
import "./globals.css";

// adjustFontFallback would add Arial right behind these two. Arial has Persian letters, so Vazirmatn would never get its turn.
// Without the opsz axis, large headings look wider than in the design.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage", adjustFontFallback: false });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", adjustFontFallback: false });
// For Persian letters, also on a card in an English Lilac. The browser loads it only when a page has some.
const vazirmatn = Vazirmatn({ subsets: ["arabic"], variable: "--font-vazirmatn", preload: false });

export const generateMetadata = async (): Promise<Metadata> => ({ title: "Lilac", description: (await getTexts()).about });

export default async function RootLayout({ children }: { children: ReactNode }) {
  const language = await getLanguage();
  return (
    <html lang={language} dir={directionOf(language)} className={`${bricolage.variable} ${figtree.variable} ${vazirmatn.variable}`}>
      <body><LanguageProvider language={language}>{children}</LanguageProvider></body>
    </html>
  );
}
