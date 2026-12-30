// What a person can change on Profile.
import { and, eq, sql } from "drizzle-orm";
import * as z from "zod";
import { db } from "./db/index.ts";
import { account, studyDays, user } from "./db/schema.ts";
import { listDecks, readyInAll, todayAt, type Database } from "./decks.ts";
import { languages, type Language } from "./texts/languages.ts";

const name = z.string().trim().min(1).max(40);

export async function updateName(userId: string, newName: string, database: Database = db) {
  await database.update(user).set({ name: name.parse(newName) }).where(eq(user.id, userId));
}

/** Someone who only uses Google has none. Not from Better Auth, because asking it here would renew the login without telling the browser. */
export const hasPassword = async (userId: string, database: Database = db) =>
  (await database.$count(account, and(eq(account.userId, userId), eq(account.providerId, "credential")))) > 0;

/** Emails and the person's other devices use it too. */
export async function updateLanguage(userId: string, newLanguage: Language, database: Database = db) {
  await database.update(user).set({ language: z.enum(languages).parse(newLanguage) }).where(eq(user.id, userId));
}

/** Takes the device's language, but never over one that the person chose meanwhile on another device. Returns the one the account has now. */
export async function adoptLanguage(userId: string, language: Language, database: Database = db) {
  const [saved] = await database.update(user).set({ language: sql`coalesce(${user.language}, ${language})` }).where(eq(user.id, userId)).returning({ language: sql<Language>`${user.language}` });
  return saved.language;
}

/** The new goal counts from today, and past days keep theirs. The table itself refuses anything but 10, 20 and 40. */
export function updateDailyGoal(userId: string, newGoal: number, database: Database = db, now = new Date()) {
  const dailyGoal = z.number().parse(newGoal);
  return database.transaction(async (tx) => {
    // First, because ratings wait for this row too, so today's cards can't change meanwhile.
    const [{ today }] = await tx.update(user).set({ dailyGoal }).where(eq(user.id, userId)).returning({ today: sql<string>`${todayAt(now)}::text` });
    const { ready } = readyInAll(await listDecks(userId, tx, now));
    await tx.update(studyDays)
      .set({ goal: sql`least(${dailyGoal}::int, ${studyDays.cardsRated} + ${ready}::int)` })
      .where(and(eq(studyDays.userId, userId), eq(studyDays.day, today)));
  });
}
