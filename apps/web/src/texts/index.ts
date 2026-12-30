import { de } from "./de.ts";
import { en, type Texts } from "./en.ts";
import { fa } from "./fa.ts";
import type { Language } from "./languages.ts";
import { ptBR } from "./pt-br.ts";

export type { Texts };

/** Everything Lilac says, in each language. */
export const texts: Record<Language, Texts> = { en, de, "pt-BR": ptBR, fa };
