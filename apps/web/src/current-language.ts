import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getUser } from "./current-user";
import { texts } from "./texts";
import { languageCookie, languageOf, languages, newChoiceCookie, type Language } from "./texts/languages";

/** The language chosen on this device, or undefined. From cookies(), because headers() still has the old one right after a change. */
export async function getDeviceLanguage() {
  const chosen = (await cookies()).get(languageCookie)?.value;
  return languages.find((language) => language === chosen);
}

/** The language chosen on Log in or Sign up that isn't in an account yet, or undefined. */
export const getNewChoice = async () => ((await cookies()).has(newChoiceCookie) ? getDeviceLanguage() : undefined);

/** The one just chosen on Log in or Sign up, then the one saved with the person, then the one of this device. */
export const getLanguage = cache(async (): Promise<Language> => (await getNewChoice()) ?? (await getUser())?.language ?? (await getDeviceLanguage()) ?? languageOf(await headers()));

/** Lilac's texts in that language, for the server. Components in the browser have useTexts(). */
export const getTexts = async () => texts[await getLanguage()];
