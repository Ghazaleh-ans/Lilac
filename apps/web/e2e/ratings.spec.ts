// Needs a real Postgres, because the in-memory one runs one transaction at a time.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../playwright.config";
import { rateCard } from "../src/cards.ts";
import { cards, studyDays, user } from "../src/db/schema.ts";
import { addDeck } from "../src/decks.ts";

test("ratings at the same moment all count, each card once, and the goal is right", async () => {
  const db = drizzle({ connection: { connectionString: env.DATABASE_URL } });
  try {
    const id = randomUUID();
    await db.insert(user).values({ id, name: "Lena", email: `${id}@example.com` });
    const deckId = await addDeck(id, { name: "German", color: "plum" }, db);
    const added = await db.insert(cards).values(Array.from({ length: 12 }, (_, i) => ({ deckId, front: `${i}`, back: "x" }))).returning();
    const now = new Date();
    const saved = await Promise.all([...added, ...added].map((card) => rateCard(id, card, "good", db, now)));
    expect(saved.filter(Boolean)).toHaveLength(12);
    expect(await db.select().from(studyDays).where(eq(studyDays.userId, id))).toMatchObject([{ cardsRated: 12, goal: 12, streak: 1 }]);
  } finally {
    await db.$client.end();
  }
});
