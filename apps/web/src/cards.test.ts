// Runs the real queries on an in-memory Postgres, so it needs no database server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { addCard, deleteCard, importCards, listFronts } from "./cards.ts";
import { cards, user } from "./db/schema.ts";
import { addDeck, listDecks } from "./decks.ts";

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
    assert.deepEqual(await add(deck, front), { errors: { front: "This front is already in the deck." } });
  }
  assert.deepEqual((await saved(deck)).map((c) => c.front), ["über".normalize("NFC")]);
  assert.ok("id" in await add(await newDeck(), "über")); // Another deck can have it too.
});

test("an empty side and a front over 500 characters are refused", async () => {
  const deck = await newDeck();
  const missing = { errors: { form: "Fill in the front and the back first." } };
  assert.deepEqual(await add(deck, " "), missing);
  assert.deepEqual(await add(deck, "neu", " "), missing);
  assert.deepEqual(await add(deck, "a".repeat(501)), { errors: { front: "Use at most 500 characters." } });
  assert.deepEqual(await saved(deck), []);
  assert.ok("id" in await add(deck, "🌸".repeat(500)));
});

test("nobody can add cards to another person's deck, or delete them", async () => {
  const deck = await newDeck();
  const noDeck = { errors: { form: "We can't find this deck. Choose another one." } };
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

test("a new deck is Purple, and isn't made when its first card fails", async () => {
  const before = await listDecks("max", db);
  assert.ok("errors" in await add({ name: "French" }, "", "x", "", "max"));
  await assert.rejects(add({ name: "French" }, "la porte", "\0", "", "max")); // Postgres can't save this character.
  assert.deepEqual(await listDecks("max", db), before);
  const card = await add({ name: " French " }, "la porte", "the door", "", "max");
  assert.ok("deckId" in card);
  assert.deepEqual(await listDecks("max", db), [{ id: card.deckId, name: "French", color: "purple", counts: [1, 0, 0, 0], ready: 1 }]);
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
  assert.deepEqual(await importCards("max", deck, lines("neu"), db), { errors: { form: "We can't find this deck. Choose another one." } });
  assert.deepEqual(await listFronts("max", deck.id, db), []);
  assert.deepEqual(await listFronts("lena", deck.id, db), ["alt"]);
});
