// Runs the real queries on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { and, asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { addCard, deleteCard, getStudyCards, importCards, listCards, listFronts, rateCard, restoreCard, updateCard } from "./cards.ts";
import { cards, user } from "./db/schema.ts";
import { addDeck, deleteDeck, listDecks, updateDeck } from "./decks.ts";

const db = drizzle();
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
await db.insert(user).values(["lena", "max"].map((id) => ({ id, name: id, email: `${id}@example.com` })));
const newDeck = async () => ({ id: await addDeck("lena", { name: "German", color: "berry" }, db) });
const add = (deck: { id: string } | { name: string }, front: string, back = "x", example = "", userId = "lena") => addCard(userId, deck, { front, back, example }, db);
const saved = (deck: { id: string }) =>
  db.select({ front: cards.front, back: cards.back, example: cards.example, stage: cards.stage }).from(cards).where(eq(cards.deckId, deck.id)).orderBy(asc(cards.addedOrder));

test("a card is saved without the spaces around it, and an empty example as none", async () => {
  const deck = await newDeck();
  await add(deck, " die Tür\u00a0", " the door ", " Die Tür ist offen. ");
  await add(deck, "das Tor", "the gate", " ");
  assert.deepEqual(await saved(deck), [
    { front: "die Tür", back: "the door", example: "Die Tür ist offen.", stage: "hard" },
    { front: "das Tor", back: "the gate", example: null, stage: "hard" },
  ]);
});

test("a front is in a deck only once, also with other spaces or another letter form", async () => {
  const deck = await newDeck();
  await add(deck, "über".normalize("NFD"));
  for (const front of ["über", " über ", "über".normalize("NFD")]) {
    assert.deepEqual(await add(deck, front), { errors: { front: "taken" } });
  }
  assert.deepEqual((await saved(deck)).map((c) => c.front), ["über".normalize("NFC")]);
  assert.ok("id" in await add(await newDeck(), "über")); // Another deck can have it too.
});

test("the Arabic ي and ك count as the Persian ی and ک, but a card keeps the ones it was written with", async () => {
  const deck = await newDeck();
  const words = await add(deck, "كتابي");
  assert.ok("id" in words);
  assert.deepEqual(await add(deck, "کتابی"), { errors: { front: "taken" } });
  const imported = await importCards("lena", deck, ["کتابی", "می\u200cروم", "يك", "یک"].map((front) => ({ front, back: "x", example: "" })), db);
  assert.ok("saved" in imported && imported.saved === 2);
  assert.deepEqual((await saved(deck)).map((c) => c.front), ["كتابي", "می\u200cروم", "يك"]);
  assert.equal(await updateCard("lena", words.id, { front: "کتابی", back: "x", example: "" }, db), undefined); // Its own look-alike isn't a duplicate.
});

test("an empty side and a front over 500 characters are refused", async () => {
  const deck = await newDeck();
  const missing = { errors: { form: "empty" } };
  assert.deepEqual(await add(deck, " "), missing);
  assert.deepEqual(await add(deck, "neu", " "), missing);
  assert.deepEqual(await add(deck, "a".repeat(501)), { errors: { front: "tooLong" } });
  assert.deepEqual(await saved(deck), []);
  assert.ok("id" in await add(deck, "🌸".repeat(500)));
});

test("nobody can add cards to another person's deck, or delete them", async () => {
  const deck = await newDeck();
  const noDeck = { errors: { form: "noDeck" } };
  assert.deepEqual(await add(deck, "neu", "x", "", "max"), noDeck);
  assert.deepEqual(await add({ id: crypto.randomUUID() }, "neu"), noDeck);
  const card = await add(deck, "neu");
  assert.ok("id" in card);
  await add(deck, "alt");
  await deleteCard("max", card.id, db);
  assert.equal((await saved(deck)).length, 2);
  await deleteCard("lena", card.id, db);
  assert.deepEqual((await saved(deck)).map((c) => c.front), ["alt"]);
});

/** A deck with a card that was reviewed, between two new ones. */
async function reviewedDeck() {
  const deck = await newDeck();
  for (const front of ["neu", "alt", "gut"]) await add(deck, front, "x", "Beispiel");
  await db.update(cards).set({ stage: "good", intervalDays: 6, lastReviewedOn: "2027-01-31" }).where(and(eq(cards.deckId, deck.id), eq(cards.front, "alt")));
  const list = () => listCards("lena", deck.id, db);
  const old = (await list()).find((c) => c.front === "alt");
  assert.ok(old);
  return { deck, list, old };
}

test("the list is in study order, and only for the deck's owner", async () => {
  const { deck, list } = await reviewedDeck();
  assert.deepEqual((await list()).map((c) => c.front), ["neu", "gut", "alt"]);
  assert.deepEqual(await listCards("max", deck.id, db), []);
});

test("an edit changes only the words, and keeps the schedule", async () => {
  const { list, old } = await reviewedDeck();
  assert.equal(old.dueOn, "2027-02-06");
  assert.equal(await updateCard("lena", old.id, { front: " älter ".normalize("NFD"), back: " older ", example: " " }, db), undefined);
  assert.deepEqual((await list()).at(-1), { ...old, front: "älter".normalize("NFC"), back: "older", example: null });
});

test("an edit refuses an empty side, a long front, and a front that another card has", async () => {
  const { list, old } = await reviewedDeck();
  const before = await list();
  const edit = (front: string, back = "x") => updateCard("lena", old.id, { front, back, example: "" }, db);
  const missing = { form: "empty" };
  assert.deepEqual(await edit(" "), missing);
  assert.deepEqual(await edit("alt", " "), missing);
  assert.deepEqual(await edit("a".repeat(501)), { front: "tooLong" });
  assert.deepEqual(await edit(" neu "), { front: "taken" });
  assert.deepEqual(await list(), before);
  assert.equal(await edit("alt", "old"), undefined); // Its own front isn't a duplicate.
});

test("undo brings back a reviewed card as it was, also when it's tried twice", async () => {
  const { list, old } = await reviewedDeck();
  const before = await list();
  const deleted = await deleteCard("lena", old.id, db);
  assert.deepEqual(deleted, old);
  assert.equal((await list()).length, 2);
  for (let i = 0; i < 2; i++) {
    assert.equal(await restoreCard("lena", deleted, db), undefined);
    assert.deepEqual(await list(), before);
  }
});

test("undo is refused when the front is in the deck again, or the deck is gone", async () => {
  const { deck, old } = await reviewedDeck();
  await deleteCard("lena", old.id, db);
  await add(deck, "alt");
  assert.deepEqual(await restoreCard("lena", old, db), { front: "taken" });
  await deleteDeck("lena", deck.id, db);
  assert.deepEqual(await restoreCard("lena", old, db), { form: "deckGone" });
});

test("nobody can change another person's cards, also not with undo", async () => {
  const { list, old } = await reviewedDeck();
  const before = await list();
  assert.deepEqual(await updateCard("max", old.id, { front: "meins", back: "mine", example: "" }, db), { form: "cardGone" });
  assert.equal(await deleteCard("max", old.id, db), undefined);
  assert.deepEqual(await restoreCard("max", { ...old, id: crypto.randomUUID(), front: "meins" }, db), { form: "deckGone" });
  const own = await addDeck("max", { name: "Mine", color: "plum" }, db);
  await restoreCard("max", { ...old, deckId: own, front: "meins" }, db); // Lena's card has this id.
  assert.deepEqual(await listCards("max", own, db), []);
  await deleteDeck("max", own, db);
  assert.deepEqual(await list(), before);
});

test("a new deck is Purple, and isn't made when its first card fails", async () => {
  const before = await listDecks("max", db);
  assert.ok("errors" in await add({ name: "French" }, "", "x", "", "max"));
  await assert.rejects(add({ name: "French" }, "la porte", "\0", "", "max")); // Postgres can't save this character.
  assert.deepEqual(await listDecks("max", db), before);
  const card = await add({ name: " French " }, "la porte", "the door", "", "max");
  assert.ok("deckId" in card);
  assert.deepEqual(await listDecks("max", db), [{ id: card.deckId, name: "French", color: "purple", counts: [1, 0, 0, 0], ready: 1, readyCounts: [1, 0, 0, 0] }]);
});

const noon = new Date("2027-03-10T12:00Z");
const good = { back: "x", stage: "good" as const, intervalDays: 10 };
const study = async (deck: { id: string }, now = noon) => (await getStudyCards("lena", deck.id, db, now))?.cards ?? [];
const schedule = async (id: string) =>
  (await db.select({ stage: cards.stage, intervalDays: cards.intervalDays, lastReviewedOn: cards.lastReviewedOn, dueOn: cards.dueOn }).from(cards).where(eq(cards.id, id)))[0];

test("a session has today's cards, Hard first, and each stage in the order they were added", async () => {
  const deck = await newDeck();
  assert.deepEqual(await study(deck), []);
  const due = { deckId: deck.id, back: "x", intervalDays: 2, lastReviewedOn: "2027-03-08" };
  await db.insert(cards).values([
    { ...due, front: "easy", stage: "easy" },
    { deckId: deck.id, front: "new 1", back: "x" },
    { ...due, front: "good 1", stage: "good" },
    { ...due, front: "good 2", stage: "good" },
    { ...due, front: "tricky", stage: "tricky" },
    { ...due, front: "hard", stage: "hard" },
    { ...due, front: "not due", stage: "hard", lastReviewedOn: "2027-03-10" },
    { deckId: deck.id, front: "new 2", back: "x" },
    { deckId: deck.id, front: "new 3", back: "x" },
  ]);
  await updateDeck("lena", deck.id, { name: "German", wordsADay: 8 }, db); // One is practiced and five are due, so two new ones fit.
  assert.deepEqual((await study(deck)).map((c) => c.front), ["new 1", "hard", "new 2", "tricky", "good 1", "good 2", "easy"]);
  assert.equal(await getStudyCards("max", deck.id, db, noon), undefined);
});

test("a rating sets the stage and the next review, and a late one counts the extra days", async () => {
  const deck = await newDeck();
  await db.insert(cards).values({ ...good, deckId: deck.id, front: "spät", lastReviewedOn: "2027-02-23" }); // Five days late.
  await add(deck, "neu");
  const [unseen, late] = await study(deck);
  assert.deepEqual(await rateCard("lena", unseen, "hard", db, noon), { lucky: false });
  assert.deepEqual(await schedule(unseen.id), { stage: "hard", intervalDays: 1, lastReviewedOn: "2027-03-10", dueOn: "2027-03-11" });
  assert.deepEqual(await rateCard("lena", late, "good", db, noon), { lucky: false });
  assert.deepEqual(await schedule(late.id), { stage: "good", intervalDays: 30, lastReviewedOn: "2027-03-10", dueOn: "2027-04-09" });
  assert.deepEqual(await study(deck), []);
});

test("rating a card twice counts once, also from a page that was open since the day before", async () => {
  const deck = await newDeck();
  await add(deck, "neu");
  const [card] = await study(deck);
  assert.equal((await Promise.all([rateCard("lena", card, "hard", db, noon), rateCard("lena", card, "easy", db, noon)])).filter(Boolean).length, 1);
  const once = await schedule(card.id);
  assert.equal(await rateCard("lena", card, "good", db, noon), undefined);
  assert.equal(await rateCard("lena", card, "good", db, new Date("2027-03-20T12:00Z")), undefined); // Due again, but this page shows it as new.
  assert.deepEqual(await schedule(card.id), once);
});

test("a rating is refused for another person's card, a card that isn't due, and an unknown rating", async () => {
  const deck = await newDeck();
  await db.insert(cards).values({ ...good, deckId: deck.id, front: "gut", lastReviewedOn: "2027-03-01" }); // Due on March 11.
  const [{ id }] = await db.select({ id: cards.id }).from(cards).where(eq(cards.deckId, deck.id));
  const card = { id, lastReviewedOn: "2027-03-01" };
  const before = await schedule(id);
  assert.equal(await rateCard("lena", card, "easy", db, noon), undefined);
  const tomorrow = new Date("2027-03-11T12:00Z");
  assert.equal(await rateCard("max", card, "easy", db, tomorrow), undefined);
  await assert.rejects(rateCard("lena", card, "great" as "good", db, tomorrow));
  assert.deepEqual(await schedule(id), before);
  assert.deepEqual(await rateCard("lena", card, "easy", db, tomorrow), { lucky: false });
});

test("a rating after midnight counts for the new day in the person's time zone", async () => {
  const deck = await newDeck();
  for (const front of ["vorher", "nachher"]) await add(deck, front);
  await db.update(user).set({ timeZone: "America/New_York" }).where(eq(user.id, "lena"));
  const midnight = Date.parse("2027-03-11T05:00Z");
  const [before, after] = await study(deck, new Date(midnight - 1));
  await rateCard("lena", before, "good", db, new Date(midnight - 1));
  await rateCard("lena", after, "good", db, new Date(midnight));
  assert.equal((await schedule(before.id)).lastReviewedOn, "2027-03-10");
  assert.equal((await schedule(after.id)).lastReviewedOn, "2027-03-11");
});

const lines = (...fronts: string[]) => fronts.map((front) => ({ front, back: "x", example: "" }));

test("an import saves the good lines in the order of the file, and skips the others", async () => {
  const deck = await newDeck();
  await add(deck, "über");
  const file = [
    { front: " die Tür ", back: " the door ", example: " Die Tür ist offen. " }, { front: "die Tür", back: "the gate", example: "" },
    ...lines("über".normalize("NFD"), " ", "a".repeat(501)), { front: "nein", back: " ", example: "" }, ...lines("das Tor", "ab"),
  ];
  assert.deepEqual(await importCards("lena", deck, file, db), { deckId: deck.id, saved: 3 });
  const after = await saved(deck);
  assert.deepEqual(after.map((c) => c.front), ["über", "die Tür", "das Tor", "ab"]);
  assert.deepEqual(after[1], { front: "die Tür", back: "the door", example: "Die Tür ist offen.", stage: "hard" });
  assert.equal(after[2].example, null);
  assert.deepEqual(await importCards("lena", deck, file, db), { deckId: deck.id, saved: 0 });
  assert.equal((await saved(deck)).length, 4);
});

test("an import saves 5,000 lines in order, and refuses more", async () => {
  const deck = await newDeck();
  const fronts = Array.from({ length: 5000 }, (_, i) => `Wort ${i}`);
  assert.deepEqual(await importCards("lena", deck, lines(...fronts), db), { deckId: deck.id, saved: 5000 });
  assert.deepEqual((await saved(deck)).map((c) => c.front), fronts);
  await assert.rejects(importCards("lena", deck, lines(...fronts, "neu"), db));
  assert.equal((await saved(deck)).length, 5000);
});

test("an import without a good line makes no new deck, and one that fails saves nothing", async () => {
  const before = await listDecks("lena", db);
  assert.ok("errors" in await importCards("lena", { name: "French" }, lines(" "), db));
  await assert.rejects(importCards("lena", { name: "French" }, lines("la porte", "\0"), db)); // Postgres can't save this character.
  assert.deepEqual(await listDecks("lena", db), before);
  const imported = await importCards("lena", { name: "French" }, lines("la porte", "le mur"), db);
  assert.ok("deckId" in imported);
  assert.deepEqual((await listDecks("lena", db)).find((d) => d.id === imported.deckId)?.counts, [2, 0, 0, 0]);
});

test("nobody can import into another person's deck, or see its fronts", async () => {
  const deck = await newDeck();
  await add(deck, "alt");
  assert.deepEqual(await importCards("max", deck, lines("neu"), db), { errors: { form: "noDeck" } });
  assert.deepEqual(await listFronts("max", deck.id, db), []);
  assert.deepEqual(await listFronts("lena", deck.id, db), ["alt"]);
});
