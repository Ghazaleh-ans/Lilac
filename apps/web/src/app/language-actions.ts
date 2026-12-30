"use server";

import { cookies } from "next/headers";
import * as z from "zod";
import { getDeviceLanguage } from "../current-language";
import { getUser, requireUser } from "../current-user";
import { adoptLanguage, updateLanguage } from "../profile";
import { languageCookie, languages, type Language } from "../texts/languages";

async function keepOnDevice(language: Language) {
  (await cookies()).set(languageCookie, language, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true });
}

/** Shows Lilac in this language on this device and, with a login, wherever this person logs in. The new cookie also draws the open page again. */
export async function chooseLanguage(chosen: Language) {
  const language = z.enum(languages).parse(chosen);
  const user = await getUser();
  if (user) await updateLanguage(user.id, language);
  await keepOnDevice(language);
}

/** Gives the device the person's language, so it stays after logging out. Someone without one gets the device's, such as from Sign up. */
export async function matchLanguage() {
  const { id, language } = await requireUser();
  if (language) return keepOnDevice(language);
  const chosen = await getDeviceLanguage();
  if (chosen) await keepOnDevice(await adoptLanguage(id, chosen));
}
