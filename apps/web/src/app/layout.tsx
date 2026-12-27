import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Without the opsz axis, large headings look wider than in the design.
const heading = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-heading" });
const text = Figtree({ subsets: ["latin"], variable: "--font-text" });

export const metadata: Metadata = {
  title: "Lilac",
  description: "A flashcard app for learning a language, a few words a day.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
