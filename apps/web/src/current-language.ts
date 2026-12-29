import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getUser } from "./current-user";
import { texts } from "./texts";
import { languageCookie, languageOf, languages, type Language } from "./texts/languages";

/** The language chosen on this device, or undefined. From cookies(), because headers() still has the old one right after a change. */
export async function getDeviceLanguage() {
  const chosen = (await cookies()).get(languageCookie)?.value;
  return languages.find((language) => language === chosen);
}

/** The language saved with the person, or else the one of this device. */
export const getLanguage = cache(async (): Promise<Language> => (await getUser())?.language ?? (await getDeviceLanguage()) ?? languageOf(await headers()));

/** Lilac's texts in that language, for the server. Components in the browser have useTexts(). */
export const getTexts = async () => texts[await getLanguage()];
