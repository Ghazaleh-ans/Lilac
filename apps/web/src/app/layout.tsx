import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import type { ReactNode } from "react";
import { getLanguage, getTexts } from "../current-language";
import { LanguageProvider } from "../texts/use-texts";
import "./globals.css";

// Without the opsz axis, large headings look wider than in the design.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const generateMetadata = async (): Promise<Metadata> => ({ title: "Lilac", description: (await getTexts()).about });

export default async function RootLayout({ children }: { children: ReactNode }) {
  const language = await getLanguage();
  return (
    <html lang={language} className={`${bricolage.variable} ${figtree.variable}`}>
      <body><LanguageProvider language={language}>{children}</LanguageProvider></body>
    </html>
  );
}
