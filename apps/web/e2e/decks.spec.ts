import { expect, test, type Page } from "@playwright/test";
import { isolate } from "../src/texts/languages.ts";
import { openHome } from "./open-home";

test.use({ timezoneId: "UTC" }); // The zone a new account starts with, so the days in the tests are the same everywhere.

test("create a deck and open it, and nobody else can", async ({ page, browser }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("French verbs");
  await page.getByRole("radio", { name: "Cherry" }).click();
  await page.getByRole("button", { name: "Create deck" }).click();
  await expect(page.getByRole("dialog", { name: "Deck created" })).toContainText(`“${isolate("French verbs")}” is on your home page.`);
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("link", { name: "French verbs 0 cards, add some" }).click();
  await expect(page.getByRole("heading", { name: "French verbs" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This deck is empty" })).toBeVisible();

  const max = await (await browser.newContext()).newPage();
  await openHome(max);
  expect((await max.goto(page.url()))?.status()).toBe(404);
  await expect(max.getByRole("heading", { name: "Deck not found" })).toBeVisible();
  await max.getByRole("link", { name: "All decks" }).click();
  await expect(max.getByRole("heading", { name: "Your decks" })).toBeVisible();
  await expect(max.getByText("French verbs")).toBeHidden();
});

test("the New deck window works with only the keyboard, and says what to fix", async ({ page }) => {
  await openHome(page);
  const newDeck = page.getByRole("button", { name: "New deck" });
  const name = page.getByLabel("Deck name");
  await newDeck.press("Enter");
  await expect(name).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Give your deck a name first.")).toBeVisible();
  await page.keyboard.type("a".repeat(61));
  await page.keyboard.press("Enter");
  await expect(page.getByText("Use at most 60 characters.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(newDeck).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(name).toHaveValue("");
  await page.keyboard.type("a".repeat(60));
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Berry" })).toBeChecked();
  await name.press("Enter");
  await expect(page.getByRole("link", { name: "Open deck" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(newDeck).toBeFocused();
  await newDeck.press("Enter");
  await name.fill("Spanish");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Open deck" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Spanish" })).toBeVisible();
});

test("add cards, undo one, and start a new deck from the list", async ({ page, browser }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("German");
  await page.getByRole("button", { name: "Create deck" }).click();
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Add cards" }).click();
  await expect(page.getByRole("combobox", { name: "Deck" })).toHaveText("German");
  const address = page.url();

  const front = page.getByLabel("Front");
  const back = page.getByLabel("Back", { exact: true });
  const example = page.getByLabel("Example sentence (optional)");
  const preview = page.getByRole("region", { name: "Preview" });
  const added = page.getByRole("region", { name: "Added just now" }).getByRole("listitem");
  await front.fill("die Tür");
  await front.press("Enter");
  await expect(page.getByText("Fill in the front and the back first.")).toBeVisible();
  await back.fill("the door");
  await example.fill("Die Tür ist offen.");
  await expect(preview).toContainText("die Türthe doorDie Tür ist offen.");
  await example.press("Enter");
  await expect(added).toHaveText(["die Tür the doorUndo"]);
  for (const field of [front, back, example]) await expect(field).toHaveValue("");
  await expect(front).toBeFocused();

  await front.fill(" die Tür ".normalize("NFD"));
  await back.fill("the gate");
  await back.press("Enter");
  await expect(page.getByText("This front is already in the deck.")).toBeVisible();
  await expect(front).toHaveAttribute("aria-invalid", "true");
  await front.fill("a".repeat(501));
  await back.press("Enter");
  await expect(page.getByText("Use at most 500 characters.")).toBeVisible();
  await front.fill("das Tor");
  await back.press("Enter");
  await expect(added).toHaveText(["das Tor the gateUndo", "die Tür the doorUndo"]);
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByText("2 cards, 25 words a day")).toBeVisible();

  await page.getByRole("link", { name: "Add cards" }).click();
  await front.fill("das Fenster");
  await back.fill("the window");
  await back.press("Enter");
  await page.getByRole("button", { name: "Undo das Fenster" }).click();
  await expect(added).toHaveCount(0);
  await expect(front).toBeFocused();

  await page.getByRole("combobox", { name: "Deck" }).click();
  await page.getByRole("option", { name: "New deck" }).click();
  await front.fill("la porte");
  await back.fill("the door");
  await back.press("Enter");
  await expect(page.getByText("Give your deck a name first.")).toBeVisible();
  await page.getByLabel("Name of the new deck").fill("French");
  await page.keyboard.press("Enter");
  await expect(added).toHaveText(["la porte the doorUndo"]);
  await expect(page.getByRole("combobox", { name: "Deck" })).toHaveText("French");
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByRole("heading", { name: "French" })).toBeVisible();
  await expect(page.getByText("1 card, 25 words a day")).toBeVisible();
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByRole("link", { name: "German 2 cards" })).toBeVisible();

  const max = await (await browser.newContext()).newPage();
  await openHome(max);
  expect((await max.goto(address))?.status()).toBe(404);
  await expect(max.getByRole("heading", { name: "Deck not found" })).toBeVisible();
});

const weekday = (daysFromToday: number, timeZone = "UTC") =>
  new Date(Date.now() + daysFromToday * 86_400_000).toLocaleDateString("en", { weekday: "short", timeZone });

test("a deck shows today's cards, its stages and the next reviews", async ({ page, browser }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("German");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Add cards" }).click();
  for (const front of ["die Tür", "das Tor"]) {
    await page.getByLabel("Front").fill(front);
    await page.getByLabel("Back", { exact: true }).fill("x");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: `Undo ${front}` })).toBeVisible();
  }
  await page.getByRole("link", { name: "Back to deck" }).click();
  const today = page.getByRole("region", { name: "Today" });
  const chart = (now: number, inTwoDays: number) =>
    page.getByRole("img", { name: [`Today ${now}`, ...[0, inTwoDays, 0, 0, 0, 0].map((n, i) => `${weekday(i + 1)} ${n}`)].join(", ") });
  await expect(page.getByText("0 of 2 words are Good or Easy")).toBeVisible();
  const address = page.url();
  await expect(today).toContainText("0 of 2words practiced today");
  await expect(chart(2, 0)).toBeVisible();

  await page.getByRole("link", { name: "Edit deck" }).click();
  await page.getByRole("textbox", { name: "Words to practice each day" }).fill("1");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(today).toContainText("0 of 1");
  await expect(chart(1, 0)).toBeVisible();

  await page.getByRole("link", { name: "Study 1 card" }).click();
  await page.getByRole("button", { name: "Show answer" }).click();
  await page.getByRole("button", { name: "Good 2 days" }).click();
  await page.getByRole("button", { name: "See your results" }).click();
  await page.getByRole("link", { name: "Back to decks" }).click();
  await page.getByRole("link", { name: "German 2 cards, 0 ready" }).click();
  await expect(page.getByText("1 of 2 words are Good or Easy")).toBeVisible();
  await expect(today).toContainText("1 of 1words practiced todayFinished for today");
  await expect(page.getByRole("link", { name: /^Study/ })).toHaveCount(0);
  await expect(chart(0, 1)).toBeVisible();
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByRole("link", { name: "German 2 cards, 0 ready" })).toBeVisible();

  // A device in another time zone changes the pages to its own day. If saving the zone fails, the next page tries again.
  // One of these two always has another date than UTC.
  const timezoneId = new Date().getUTCHours() < 11 ? "Pacific/Pago_Pago" : "Pacific/Kiritimati";
  const away = await (await browser.newContext({ timezoneId, storageState: await page.context().storageState() })).newPage();
  const chartIn = (timeZone: string) => away.getByRole("img", { name: new RegExp(`^Today \\d, ${weekday(1, timeZone)} `) });
  await away.route("**/api/auth/update-user", (route) => route.fulfill({ status: 500 }), { times: 1 });
  const failed = away.waitForResponse("**/api/auth/update-user");
  await away.goto(address);
  await failed;
  await expect(chartIn("UTC")).toBeVisible();
  const saved = away.waitForResponse("**/api/auth/update-user");
  await away.getByRole("link", { name: "Edit deck" }).click();
  await saved;
  await away.goBack();
  await expect(chartIn(timezoneId)).toBeVisible();
});

test("edit, delete and undo a card, with only the keyboard", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("German");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Edit deck" }).click();
  await expect(page.getByText("No cards yet.")).toBeVisible();
  await page.getByRole("link", { name: "Add cards" }).click();
  for (const [front, back] of [["die Tür", "the door"], ["das Tor", "the gate"]]) {
    await page.getByLabel("Front").fill(front);
    await page.getByLabel("Back", { exact: true }).fill(back);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: `Undo ${front}` })).toBeVisible();
  }
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByText("2 cards, 25 words a day")).toBeVisible();
  for (const words of ["die Tür", "the door"]) await expect(page.getByText(words)).toHaveCount(0);
  await page.getByRole("link", { name: "Edit deck" }).click();

  // The table on desktop and the list on a phone are both in the page, and only one shows.
  const section = page.getByRole("region", { name: "Cards" });
  const front = section.getByRole("textbox", { name: "Front" });
  const back = section.getByRole("textbox", { name: "Back" });
  const edit = (name: string) => section.getByRole("button", { name: `Edit ${name}` });
  await page.getByLabel("Deck name").fill("Deutsch"); // Changing the cards keeps this.
  await edit("die Tür").press("Enter");
  await expect(front).toBeFocused();
  await front.fill(" ");
  await front.press("Enter");
  await expect(section.getByText("Fill this in first.").filter({ visible: true })).toBeVisible();
  await front.fill("das Tor");
  await front.press("Enter");
  await expect(section.getByText("This front is already in the deck.").filter({ visible: true })).toBeVisible();
  await front.press("Escape");
  await expect(edit("die Tür")).toBeFocused();
  await edit("die Tür").press("Enter");
  await expect(front).toHaveValue("die Tür");
  await front.fill("die Haustür");
  await back.fill("the front door");
  await section.getByRole("textbox", { name: "Example" }).fill("Die Haustür ist offen.");
  await back.press("Enter");
  await expect(edit("die Haustür")).toBeFocused();
  for (const words of ["the front door", "Die Haustür ist offen."]) await expect(section.getByText(words).filter({ visible: true })).toBeVisible();

  await section.getByRole("button", { name: "Delete die Haustür" }).press("Enter");
  await expect(section.getByText(`Deleted “${isolate("die Haustür")}”.`)).toBeVisible();
  await expect(edit("die Haustür")).toBeHidden();
  await expect(section.getByRole("radio", { name: "All 1" })).toBeChecked();
  await expect(section.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(section.getByText(`Deleted “${isolate("die Haustür")}”.`)).toBeHidden();
  await expect(section.getByRole("button", { name: /^Edit / })).toHaveText(["Edit", "Edit"]);
  await expect(section.getByRole("button", { name: /^Edit / }).first()).toHaveAccessibleName("Edit die Haustür"); // Its old place.

  await section.getByRole("radio", { name: "Easy 0" }).click();
  await expect(section.getByText("No cards in this stage.")).toBeVisible();
  await section.getByRole("radio", { name: "Hard 2" }).click();
  await expect(edit("das Tor")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "Deutsch" })).toBeVisible();
});

test("a deck picked while the first card of a new deck is saved stays picked", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("German");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Add cards" }).click();
  const deck = page.getByRole("combobox", { name: "Deck" });
  const front = page.getByLabel("Front");
  const back = page.getByLabel("Back", { exact: true });
  await deck.click();
  await page.getByRole("option", { name: "New deck" }).click();
  await page.getByLabel("Name of the new deck").fill("French");
  await front.fill("la porte");
  await back.fill("the door");

  let answer = () => {};
  const held = new Promise<void>((resolve) => { answer = resolve; });
  await page.route("**/add", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await back.press("Enter");
  await expect(page.getByLabel("Name of the new deck")).not.toBeEditable();
  await deck.click();
  await page.getByRole("option", { name: "German" }).click();
  await front.fill("das Tor");
  answer();
  await expect(page.getByRole("button", { name: "Undo la porte" })).toBeVisible();
  await expect(deck).toHaveText("German");
  await expect(front).toHaveValue("das Tor");
});

test("a deck that was saved without an answer is there after a reload", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("French verbs");
  await page.route("/", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort();
  });
  await page.getByRole("button", { name: "Create deck" }).click();
  await expect(page.getByText("Reload the page to check")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: /French verbs/ })).toHaveCount(1);
});

test("rename a deck, change its words a day, and delete it", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("French verbs");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Edit deck" }).click();
  const name = page.getByLabel("Deck name");
  const words = page.getByRole("textbox", { name: "Words to practice each day" });
  const done = page.getByRole("button", { name: "Done" });
  await expect(words).toHaveValue("25");

  await name.fill(" ");
  await done.click();
  await expect(page.getByText("Give your deck a name first.")).toBeVisible();
  await name.fill("Italian verbs");
  await page.getByRole("button", { name: "More words" }).click();
  await expect(words).toHaveValue("30");
  await page.getByRole("button", { name: "Fewer words" }).click();
  for (const wrong of ["201", ""]) {
    await words.fill(wrong);
    await done.click();
    await expect(page.getByText("Use a number from 1 to 200.")).toBeVisible();
    await expect(words).toHaveValue(wrong);
  }
  await words.fill("42");
  await done.click();
  await expect(page.getByRole("heading", { name: "Italian verbs" })).toBeVisible();
  await page.goBack();
  await expect(name).toHaveValue("Italian verbs");
  await expect(words).toHaveValue("42");
  await page.reload();
  await expect(words).toHaveValue("42");

  const ask = page.getByRole("button", { name: "Delete this deck" });
  const question = page.getByRole("alertdialog", { name: `Delete “${isolate("Italian verbs")}”?` });
  await ask.click();
  await expect(question).toContainText("It has no cards yet. You can't undo this.");
  await expect(page.getByRole("button", { name: "Keep deck" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(ask).toBeFocused();
  await ask.press("Enter");
  await page.getByRole("button", { name: "Delete deck" }).click();
  await expect(page.getByRole("heading", { name: "Deck deleted" })).toBeVisible();
  await expect(page.getByText(`“${isolate("Italian verbs")}” is gone.`)).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to your decks" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Your decks" })).toBeVisible();
  await expect(page.getByText("Italian verbs")).toBeHidden();
});

async function openImport(page: Page, deck: string) {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill(deck);
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Import a CSV file" }).click();
  await expect(page.getByRole("tab", { name: "CSV file" })).toHaveAttribute("aria-selected", "true");
}

const csv = (name: string, text: string | Buffer) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });

test("import the example file, once", async ({ page }) => {
  await openImport(page, "German");
  await page.getByRole("button", { name: "Try it with an example file" }).click();
  await expect(page.getByText("german-words.csv, 8 cards")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Back column" })).toHaveText("back");
  await expect(page.getByRole("row", { name: "der Umzug" })).toContainText("Back is empty");
  await expect(page.getByText("1 card will be skipped.")).toBeVisible();

  // Matches the columns wrongly and back.
  await page.getByRole("combobox", { name: "Back column" }).click();
  await page.getByRole("option", { name: "None" }).click();
  await expect(page.getByRole("button", { name: "Import 0 cards" })).toBeDisabled();
  await page.getByRole("combobox", { name: "Back column" }).click();
  await page.getByRole("option", { name: "back" }).click();

  await page.getByRole("button", { name: "Import 7 cards" }).dblclick();
  await expect(page.getByText("7 cards added. They start as Hard, so you will see them first.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Import/ })).toHaveCount(0);

  await expect(page.getByRole("button", { name: "Use another file" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Choose a CSV file")).toBeFocused();
  await page.getByRole("button", { name: "Try it with an example file" }).click();
  await expect(page.getByRole("cell", { name: "Already in deck" })).toHaveCount(7);
  await expect(page.getByRole("button", { name: "Import 0 cards" })).toBeDisabled();
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByText("7 cards, 25 words a day")).toBeVisible();
});

test("study cards straight after an import", async ({ page }) => {
  await openImport(page, "German");
  await page.getByRole("button", { name: "Try it with an example file" }).click();
  const study = page.getByRole("link", { name: "Study them now" });
  await expect(study).toHaveCount(0);
  await page.getByRole("button", { name: "Import 7 cards" }).click();
  await study.click();
  await expect(page.getByRole("article")).toHaveText("Hard7 cards leftder Termin");
});

test("import an old Excel file into a new deck, and see cards that were just added", async ({ page }) => {
  await openImport(page, "German");
  await page.getByLabel("Choose a CSV file").setInputFiles(csv("alt.csv", Buffer.from("Tür;door\r\nschön;nice\r\nTür;gate\r\n", "latin1")));
  await expect(page.getByRole("row", { name: "schön nice Ready" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Tür gate Already in deck" })).toBeVisible();

  await page.getByRole("tab", { name: "One by one" }).click();
  await page.getByLabel("Front", { exact: true }).fill("schön");
  await page.getByLabel("Back", { exact: true }).fill("beautiful");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Undo schön" })).toBeVisible();
  await page.getByRole("tab", { name: "CSV file" }).click();
  await expect(page.getByRole("button", { name: "Import 1 card" })).toBeVisible();

  await page.getByRole("combobox", { name: "Deck" }).click();
  await page.getByRole("option", { name: "New deck" }).click();
  await page.getByRole("button", { name: "Import 2 cards" }).click();
  await expect(page.getByText("Give your deck a name first.")).toBeVisible();
  await expect(page.getByLabel("Name of the new deck")).toBeFocused();
  await page.getByLabel("Name of the new deck").fill("Adjectives");
  await page.getByRole("button", { name: "Import 2 cards" }).click();
  await expect(page.getByText("2 cards added.")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Deck" })).toHaveText("Adjectives");
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByRole("heading", { name: "Adjectives" })).toBeVisible();
  await expect(page.getByText("2 cards, 25 words a day")).toBeVisible();
});

test("a second import after a lost answer adds nothing twice", async ({ page }) => {
  await openImport(page, "German");
  await page.getByRole("button", { name: "Try it with an example file" }).click();
  const send = page.getByRole("button", { name: "Import 7 cards" });
  await expect(send).toBeEnabled();
  await page.route("**/add?tab=csv", async (route) => {
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await send.click();
  await expect(page.getByText("We can't tell if your cards were added.")).toBeVisible();
  await send.click();
  await expect(page.getByText("0 cards added. The rest were already in the deck.")).toBeVisible();
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByText("7 cards, 25 words a day")).toBeVisible();
});

test("a new deck whose answer got lost isn't made twice, also from the other tab", async ({ page }) => {
  await openImport(page, "German");
  await page.getByRole("button", { name: "Try it with an example file" }).click();
  await page.getByRole("combobox", { name: "Deck" }).click();
  await page.getByRole("option", { name: "New deck" }).click();
  await page.getByLabel("Name of the new deck").fill("French");
  await page.route("**/add?tab=csv", async (route) => {
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await page.getByRole("button", { name: "Import 7 cards" }).click();
  const warning = page.getByText("We can't tell if your deck was created.");
  await expect(warning).toBeVisible();
  await page.getByRole("tab", { name: "One by one" }).click();
  await page.getByLabel("Front", { exact: true }).fill("la porte");
  await page.getByLabel("Back", { exact: true }).fill("the door");
  await expect(warning).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(warning).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^French/ })).toHaveCount(1);
});

test("5,000 long lines can be imported, and other files are refused", async ({ page }) => {
  await openImport(page, "German");
  const choose = page.getByLabel("Choose a CSV file");
  // Almost 2 MB, so it also checks the size of the request.
  const line = (i: number) => `Wort ${i},word ${i},${"ü".repeat(185)}\n`;
  const list = Array.from({ length: 5000 }, (_, i) => line(i)).join("");
  for (const [file, message] of [
    [csv("words.xlsx", "x"), "Choose a .csv, .tsv or .txt file."],
    [csv("words.csv", "PK\0\0"), "We can't read this file."],
    [csv("words.csv", "front,back\n"), "This file has no cards."],
    [csv("words.csv", "a,b\n".repeat(5001)), "This file has more than 5,000 lines."],
    [csv("words.csv", list + list), "This file is too large."],
  ] as const) {
    await choose.setInputFiles(file);
    await expect(page.getByText(message)).toBeVisible();
  }
  await choose.setInputFiles(csv("words.csv", list));
  await page.getByRole("button", { name: "Import 5,000 cards" }).click();
  await expect(page.getByText("5,000 cards added.")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("link", { name: "Back to deck" }).click();
  await expect(page.getByText("5,000 cards, 25 words a day")).toBeVisible();
});
