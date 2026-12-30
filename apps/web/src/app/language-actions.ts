"use server";

import { cookies } from "next/headers";
import * as z from "zod";
import { getDeviceLanguage, getNewChoice } from "../current-language";
import { getUser, requireUser } from "../current-user";
import { adoptLanguage, updateLanguage } from "../profile";
import { languageCookie, languages, newChoiceCookie, type Language } from "../texts/languages";

async function keepOnDevice(language: Language) {
  (await cookies()).set(languageCookie, language, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true });
}

/** Shows Lilac in this language on this device and wherever this person logs in. Without a login, the next one saves it in the account. The new cookie also draws the open page again. */
export async function chooseLanguage(chosen: Language) {
  const language = z.enum(languages).parse(chosen);
  const user = await getUser();
  if (user) await updateLanguage(user.id, language);
  await keepOnDevice(language);
  if (user) (await cookies()).delete(newChoiceCookie);
  else (await cookies()).set(newChoiceCookie, "1", { sameSite: "lax", httpOnly: true });
}

/** Saves the language just chosen on Log in or Sign up. Otherwise gives the device the person's language, so it stays after logging out. Someone without one gets the device's. */
export async function matchLanguage() {
  const { id, language } = await requireUser();
  const newChoice = await getNewChoice();
  if (newChoice) {
    await updateLanguage(id, newChoice);
    (await cookies()).delete(newChoiceCookie);
    return;
  }
  if (language) return keepOnDevice(language);
  const chosen = await getDeviceLanguage();
  if (chosen) await keepOnDevice(await adoptLanguage(id, chosen));
}
