import { expect, test, type Page } from "@playwright/test";
import { bloomMessage } from "../src/components/bloom.ts";
import { en } from "../src/texts/en.ts";
import { isolate } from "../src/texts/languages.ts";
import { openHome } from "./open-home";

test.use({ timezoneId: "UTC" }); // The zone a new account starts with.

type Words = { front: string; back: string; example?: string };

/** Opens the page of a new person's new deck with these new cards. */
async function openDeck(page: Page, cards: Words[]) {
  await openHome(page);
  await createDeck(page, "German", cards);
}

/** From Home to the new deck's page. */
async function createDeck(page: Page, name: string, cards: Words[]) {
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill(name);
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Add cards" }).click();
  for (const { front, back, example = "" } of cards) {
    await page.getByLabel("Front").fill(front);
    await page.getByLabel("Back", { exact: true }).fill(back);
    await page.getByLabel("Example sentence (optional)").fill(example);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: `Undo ${front}` })).toBeVisible();
  }
  await page.getByRole("link", { name: "Back to deck" }).click();
}

const door = { front: "die Tür", back: "the door", example: "Die Tür ist offen." };
const gate = { front: "das Tor", back: "the gate" };
const window = { front: "das Fenster", back: "the window" };

test("Home without cards has nothing to start, and one deck starts straight away", async ({ page }) => {
  await openHome(page);
  const start = page.getByText("Start studying");
  await expect(page.getByRole("heading", { name: "Make your first deck" })).toBeVisible();
  await expect(start).toHaveCount(0);
  await createDeck(page, "German", []);
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByRole("heading", { name: "Add your first cards" })).toBeVisible();
  await expect(start).toHaveCount(0);
  await createDeck(page, "French", [{ front: "la porte", back: "the door" }]);
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByRole("region", { name: "1 card is ready for you" })).toContainText("1 Hard0 Tricky0 Good0 Easy");
  await page.getByRole("link", { name: "Start studying" }).click();
  await expect(page.getByRole("article")).toHaveText("Hard1 card leftla porte");

  await page.getByRole("button", { name: "Show answer" }).click();
  await page.getByRole("button", { name: "Good" }).click();
  await page.getByRole("button", { name: "See your results" }).click();
  await page.getByRole("link", { name: "Back to decks" }).click();
  await expect(page.getByRole("heading", { name: "Finished for today" })).toBeVisible();
  await expect(start).toHaveCount(0);
});

test("Home shows the XP, today's flower and the streak after a session", async ({ page }) => {
  await openHome(page);
  const today = page.locator("[aria-current=date]");
  const xp = page.getByRole("progressbar", { name: "XP to level 2" });
  await expect(page.getByText("0 days in a row")).toBeVisible();
  await expect(page.getByText("cards today")).toHaveCount(0); // Without cards there is no goal.
  await createDeck(page, "German", [door, gate, window]);
  await page.getByRole("link", { name: "All decks" }).click();
  const panel = page.getByRole("region", { name: "3 cards are ready for you" });
  await expect(panel).toContainText("0 of 3cards today. Each quarter of the goal opens a petal.");
  await expect(panel.getByText("Today's flower with none of four petals open")).toBeAttached();
  await expect(page.getByText("Level 1")).toBeVisible();
  await expect(xp).toHaveAttribute("aria-valuetext", "0 of 125 XP");

  await page.getByRole("link", { name: "Start studying" }).click();
  for (const word of ["die Tür", "das Tor"]) {
    await expect(page.getByRole("article")).toContainText(word);
    await page.getByRole("button", { name: "Show answer" }).click();
    await page.getByRole("button", { name: "Good" }).click();
  }
  await expect(page.getByRole("article")).toContainText("das Fenster");
  await page.getByRole("link", { name: "Leave session" }).click();
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByRole("region", { name: "1 card is ready for you" })).toContainText("2 of 3cards today.");
  await expect(page.getByText("Today's flower with two of four petals open")).toBeAttached();
  await expect(today).toContainText("2 of four petals");
  await expect(page.getByText("1 day in a row")).toBeVisible();
  await expect(xp).toHaveAttribute("aria-valuetext", "10 of 125 XP");
});

test("with two decks, Start studying asks which one, with only the keyboard", async ({ page }) => {
  await openDeck(page, [door, gate]);
  await page.getByRole("link", { name: "All decks" }).click();
  await createDeck(page, "Empty", []);
  await page.getByRole("link", { name: "All decks" }).click();
  await createDeck(page, "French", [{ front: "la porte", back: "the door" }]);
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByRole("region", { name: "3 cards are ready for you" })).toContainText("3 Hard");

  const start = page.getByRole("button", { name: "Start studying" });
  const choose = page.getByRole("dialog", { name: "Choose a deck" });
  await start.press("Enter");
  await expect(choose.getByRole("link")).toHaveText(["French 1 ready", "German 2 ready"]);
  await expect(choose.getByRole("link", { name: "French" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(choose).toBeHidden();
  await expect(start).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(choose.getByRole("link", { name: "French" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(choose.getByRole("link", { name: "German" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("article")).toHaveText("Hard2 cards leftdie Tür");
});

test("study a deck to the end with only the keyboard", async ({ page }) => {
  await openDeck(page, [door, gate]);
  await page.getByRole("link", { name: "Study 2 cards" }).press("Enter");
  const show = page.getByRole("button", { name: "Show answer" });
  const card = page.getByRole("article");
  await expect(show).toBeFocused();
  await expect(show).toHaveAccessibleDescription("die Tür");
  await expect(card).toHaveText("Hard2 cards leftdie Tür");
  await expect(page.getByRole("img", { name: "0 of 2 cards finished" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(card).toContainText("the doorDie Tür ist offen.");
  await expect(page.getByText("the door")).toBeInViewport();
  await expect(page.getByRole("group", { name: "How well did you remember it?" }).getByRole("button")).toHaveText(["Hard1 day", "Tricky1 day", "Good2 days", "Easy5 days"]);
  for (const name of ["Hard", "Tricky", "Good", "Easy"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name })).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(card).toHaveText("Hard1 card leftdas Tor");
  await expect(page.getByText("5 XP")).toBeVisible();
  await expect(page.getByRole("img", { name: "1 of 2 cards finished" })).toBeVisible();
  await expect(show).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const results = page.getByRole("button", { name: "See your results" });
  await expect(results).toBeFocused();
  await expect(results).toHaveAccessibleDescription(new RegExp(`${isolate("German")} is finished for today`));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "How your 2 cards ended up" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to decks" })).toBeFocused();
  await page.reload(); // A session that is over isn't kept.
  await expect(page.getByRole("heading", { name: "No cards left" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to deck" })).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("region", { name: "Today" })).toContainText("2 of 2words practiced todayFinished for today");
  await expect(page.getByText("1 of 2 words are Good or Easy")).toBeVisible();
});

/** Rates cards of the open session, one by one. */
async function rateAll(page: Page, ratings: string[], left = ratings.length) {
  for (const [i, name] of ratings.entries()) {
    await expect(page.getByText(`${left - i} ${left - i === 1 ? "card" : "cards"} left`)).toBeVisible();
    await page.getByRole("button", { name: "Show answer" }).click();
    await page.getByRole("button", { name }).click();
  }
}

test("a finished deck shows the message of the day and the results, with the numbers of Home", async ({ page }) => {
  await openDeck(page, [door, gate, window]);
  await page.getByRole("link", { name: "All decks" }).click();
  await createDeck(page, "French", [{ front: "la porte", back: "the door" }]);
  await page.getByRole("link", { name: "All decks" }).click();
  await page.getByRole("link", { name: /German/ }).click();
  await page.getByRole("link", { name: "Study 3 cards" }).click();
  await rateAll(page, ["Good", "Hard", "Good"]);
  await expect(page.getByText(`${isolate("German")} is finished for today`)).toBeVisible();
  const [title, text] = bloomMessage(new Date().toISOString().slice(0, 10), en);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByText(text)).toBeVisible();

  await page.getByRole("button", { name: "See your results" }).click();
  await expect(page.getByRole("main")).toContainText("How your 3 cards ended up1Hard0Tricky2Good0Easy");
  await expect(page.getByRole("listitem")).toHaveText(["+15 XP, 110 to go until level 2", "3 of 4 cards today, so three petals are open", "1 day in a row"]);
  await page.getByRole("link", { name: "Back to decks" }).click();
  await expect(page.getByRole("region", { name: "1 card is ready for you" })).toContainText("3 of 4cards today.");
  await expect(page.getByRole("progressbar", { name: "XP to level 2" })).toHaveAttribute("aria-valuetext", "15 of 125 XP");
  await expect(page.getByText("1 day in a row")).toBeVisible();
});

test("8 cards in a row without a Hard earn a lucky flower, on Results and on Home, and a longer run no other", async ({ page }) => {
  const asked: string[] = []; // The ratings that ask the server for a flower.
  page.on("request", (request) => { if (request.postData()?.endsWith('"good",true]')) asked.push(request.url()); });
  const words = Array.from({ length: 9 }, (_, i) => ({ front: `Wort ${i + 1}`, back: "word" }));
  await openDeck(page, words);
  await page.getByRole("link", { name: "Study 9 cards" }).click();
  await rateAll(page, Array(8).fill("Good"), 9);
  await expect(page.getByRole("article")).toContainText("Wort 9");
  // Leaving after the 8th card keeps the flower.
  const other = await page.context().newPage();
  await other.goto("/");
  const day = new Date().toLocaleDateString("en", { weekday: "long", timeZone: "UTC" });
  await expect(other.getByText(`1 day in a row. ${day}'s flower has five petals. Lucky!`)).toBeVisible();
  await expect(other.locator("[aria-current=date]").getByText("Lucky five petal flower")).toBeAttached();

  await rateAll(page, ["Good"]);
  await page.getByRole("button", { name: "See your results" }).click();
  expect(asked).toHaveLength(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You found a lucky flower");
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await expect(page.getByRole("main")).toContainText("How your 9 cards ended up0Hard0Tricky9Good0Easy");
});

test("a session that ends while the deck has another card shows the results without the message", async ({ page }) => {
  await openDeck(page, [door]);
  await page.getByRole("link", { name: "Study 1 card" }).click();
  await expect(page.getByRole("article")).toBeVisible();
  const other = await page.context().newPage();
  await other.goto(page.url().replace(/study$/, "add"));
  await other.getByLabel("Front").fill("das Tor");
  await other.getByLabel("Back", { exact: true }).fill("the gate");
  await other.keyboard.press("Enter");
  await expect(other.getByRole("button", { name: "Undo das Tor" })).toBeVisible();
  await rateAll(page, ["Easy"]);
  await expect(page.getByRole("heading", { name: "How your 1 card ended up" })).toBeVisible();
  await expect(page.getByRole("listitem").nth(1)).toHaveText("1 of 2 cards today, so two petals are open");
});

/** From Home, imports new cards into a new deck and starts its session. */
async function importAndStudy(page: Page, count: number) {
  await createDeck(page, "German", []);
  await page.getByRole("link", { name: "Import a CSV file" }).click();
  const lines = Array.from({ length: count }, (_, i) => `Wort ${i + 1},word ${i + 1}`).join("\n");
  await page.getByLabel("Choose a CSV file").setInputFiles({ name: "words.csv", mimeType: "text/csv", buffer: Buffer.from(lines) });
  await page.getByRole("button", { name: `Import ${count} cards` }).click();
  await page.getByRole("link", { name: "Study them now" }).click();
}

/** From Home, rates 25 cards of a new deck. Ends on the results. */
async function finish25(page: Page) {
  await importAndStudy(page, 25);
  await rateAll(page, [...Array(5).fill("Hard"), ...Array(20).fill("Good")]);
  await page.getByRole("button", { name: "See your results" }).click();
  await expect(page.getByRole("listitem").first()).toHaveText("+125 XP, 200 to go until level 3");
  await expect(page.getByRole("link", { name: "Back to decks" })).toHaveCount(0);
}

test("a session that reaches a level ends with its page, with the numbers of Profile", async ({ page }) => {
  await openHome(page);
  await finish25(page);
  await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
  await page.keyboard.press("Enter");
  const title = page.getByRole("heading", { name: "You reached level 2" });
  await expect(title).toBeFocused(); // So a screen reader says it.
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.getByText("Level 2", { exact: true })).toBeInViewport();
  await expect(page.getByText("Lena")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText(["1 day in a row", "1 lucky flower", "20 words known well"]);
  await expect(page.getByText("Keep studying")).toHaveCount(0); // No deck has ready cards.
  await page.getByRole("link", { name: "Back to decks" }).click();
  await expect(page.getByRole("heading", { name: "Finished for today" })).toBeVisible();

  await page.goto("/profile");
  const progress = page.getByRole("region", { name: "Streak, lucky flowers and words" });
  await expect(progress).toContainText("1 day");
  await expect(progress).toContainText("1 lucky flower");
  await expect(progress).toContainText("20 of 25 words");
});

test("a new level can be shared, and nothing reaches a network before that", async ({ page, context, baseURL }) => {
  const outside: string[] = [];
  await context.route((url) => url.origin !== baseURL, (route) => {
    outside.push(route.request().url());
    return route.fulfill({ body: "" });
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openHome(page);
  await finish25(page);
  await page.getByRole("button", { name: "Next" }).click();
  const share = page.getByRole("region", { name: "Share your level" });
  const note = share.getByRole("status");
  await expect(share.getByRole("link")).toHaveCount(3);
  await page.waitForLoadState("networkidle");
  expect(outside).toEqual([]);

  const link = encodeURIComponent(baseURL!);
  const text = encodeURIComponent("I just reached level 2 on Lilac.");
  for (const [network, address] of [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${link}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${link}`],
    ["X", `https://x.com/intent/tweet?text=${text}&url=${link}`],
  ]) {
    const opened = page.waitForEvent("popup");
    await share.getByRole("link", { name: `Share on ${network}`, exact: true }).click();
    const tab = await opened;
    await expect(tab).toHaveURL(address);
    await tab.close();
  }

  await share.getByRole("button", { name: "Copy link" }).click();
  await expect(note).toHaveText("Link copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(baseURL);
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("blocked")); });
  await share.getByRole("button", { name: "Copy link" }).click();
  await expect(note).toHaveText("Could not copy the link");

  const instagram = share.getByRole("button", { name: "Share on Instagram" });
  /** Plays a device whose share menu ends with this error, or has none. */
  const shareMenu = (error?: string) => page.evaluate((error) => {
    const menu = async (data: ShareData) => {
      document.title = JSON.stringify(data);
      throw new DOMException("", error);
    };
    Object.defineProperty(navigator, "share", { configurable: true, value: error && menu });
  }, error);
  await shareMenu("AbortError"); // The person closed it.
  await instagram.click();
  await expect(page).toHaveTitle(JSON.stringify({ text: "I just reached level 2 on Lilac.", url: baseURL }));
  await page.waitForTimeout(300); // A message would come after 100 ms.
  await expect(note).toBeEmpty();
  for (const error of ["NotAllowedError", undefined]) {
    await share.getByRole("button", { name: "Copy link" }).click();
    await expect(note).toHaveText("Could not copy the link");
    await shareMenu(error);
    await instagram.click();
    await expect(note).toHaveText("Take a screenshot of your card, then post it from the Instagram app.");
  }

  // Over plain http there is no clipboard. A screen reader says a message again only if the page was without it.
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  for (const [button, message] of [[instagram, "Take a screenshot of your card, then post it from the Instagram app."], [share.getByRole("button", { name: "Copy link" }), "Could not copy the link"]] as const) {
    await button.click();
    await expect(note).toHaveText(message);
    const said = await note.evaluateHandle((element) => {
      const texts: string[] = [];
      new MutationObserver(() => texts.push(element.textContent)).observe(element, { childList: true, characterData: true, subtree: true });
      return texts;
    });
    await button.click();
    await expect.poll(() => said.jsonValue()).toEqual(["", message]);
  }
});

test("Keep studying on Level up starts another deck, and no flower moves with reduce motion", async ({ page }) => {
  await openHome(page);
  await createDeck(page, "French", [{ front: "la porte", back: "the door" }]);
  await page.getByRole("link", { name: "All decks" }).click();
  await finish25(page);
  await page.getByRole("button", { name: "Next" }).click();
  const moving = () => page.locator("svg *").evaluateAll((parts) => parts.filter((part) => getComputedStyle(part).animationName !== "none").length);
  expect(await moving()).toBeGreaterThan(50);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await moving()).toBe(0);
  await page.getByRole("link", { name: "Keep studying" }).click();
  await expect(page.getByRole("article")).toHaveText("Hard1 card leftla porte");
});

test("Keep studying on Level up starts the same deck again when it has another card", async ({ page }) => {
  await openDeck(page, [door]);
  await page.getByRole("link", { name: "Study 1 card" }).click();
  await rateAll(page, ["Good"]);
  await page.getByRole("button", { name: "See your results" }).click();
  await page.getByRole("link", { name: "Back to decks" }).click(); // 5 XP reach no level.
  await importAndStudy(page, 24);
  await expect(page.getByRole("article")).toBeVisible();
  const other = await page.context().newPage();
  await other.goto(page.url().replace(/study$/, "add"));
  await other.getByLabel("Front").fill("das Tor");
  await other.getByLabel("Back", { exact: true }).fill("the gate");
  await other.keyboard.press("Enter");
  await expect(other.getByRole("button", { name: "Undo das Tor" })).toBeVisible();
  await other.close(); // A page in the background is slow.
  await rateAll(page, Array(24).fill("Good"));
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "You reached level 2" })).toBeVisible();
  await page.getByRole("link", { name: "Keep studying" }).click();
  await expect(page.getByRole("article")).toHaveText("Hard1 card leftdas Tor");
});

test("the flowers around the message open, but don't move with reduce motion", async ({ page }) => {
  const moving = () => page.locator("svg g").evaluateAll((flowers) => flowers.filter((f) => getComputedStyle(f).animationName !== "none").length);
  await openDeck(page, [door]);
  await page.getByRole("link", { name: "Study 1 card" }).click();
  await rateAll(page, ["Good"]);
  await expect.poll(moving).toBeGreaterThan(50);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await moving()).toBe(0);
});

test("leave halfway, and a new session has the rest", async ({ page, browser }) => {
  await openDeck(page, [door, gate, window]);
  await page.getByRole("link", { name: "Study 3 cards" }).click();
  await page.getByRole("button", { name: "Show answer" }).dblclick({ position: { x: 40, y: 40 } }); // The second click lands on "Hard".
  await expect(page.getByText("the door")).toBeVisible();
  await expect(page.getByText("3 cards left")).toBeVisible();
  await page.getByRole("button", { name: "Tricky" }).click();
  await expect(page.getByText("das Tor")).toBeVisible();
  const address = page.url();
  await page.getByRole("link", { name: "Leave session" }).click();
  await expect(page.getByRole("region", { name: "Today" })).toContainText("1 of 3");
  await page.getByRole("link", { name: "Study 2 cards" }).click();
  await expect(page.getByRole("article")).toHaveText("Hard2 cards leftdas Tor");
  await expect(page.getByText("0 XP")).toBeVisible();

  const max = await (await browser.newContext()).newPage();
  await openHome(max);
  expect((await max.goto(address))?.status()).toBe(404);
});

test("a rating that isn't saved can be tried again, and one from another tab counts once", async ({ page }) => {
  await openDeck(page, [door, gate]);
  await page.getByRole("link", { name: "Study 2 cards" }).click();
  await page.getByRole("button", { name: "Show answer" }).click();
  const other = await page.context().newPage();
  await other.goto(page.url());
  await other.getByRole("button", { name: "Show answer" }).click();

  await page.route("**/study", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await page.getByRole("button", { name: "Good" }).click();
  await expect(page.getByText("We can't tell if your rating was saved.")).toBeVisible();
  await expect(page.getByText("the door")).toBeVisible();
  await page.unroute("**/study");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("article")).toHaveText("Hard1 card leftdas Tor");
  await expect(page.getByText("We can't tell")).toBeHidden();
  await expect(page.getByRole("button", { name: "Show answer" })).toBeFocused();

  await other.getByRole("button", { name: "Hard" }).click();
  await expect(other.getByText("The last card was already rated or deleted, so we skipped it.")).toBeVisible();
  await expect(other.getByRole("article")).toHaveText("Hard1 card leftdas Tor");
  await expect(other.getByText("0 XP")).toBeVisible();
  await other.getByRole("link", { name: "Leave session" }).click();
  await expect(other.getByText("1 of 2 words are Good or Easy")).toBeVisible();
});

test("a last card deleted in another tab isn't in the results, also when they load at the second try", async ({ page }) => {
  await openDeck(page, [door, gate]);
  await page.getByRole("link", { name: "Study 2 cards" }).click();
  await rateAll(page, ["Good"], 2);
  await expect(page.getByRole("article")).toContainText("das Tor");
  const other = await page.context().newPage();
  await other.goto(page.url().replace(/study$/, "edit"));
  await other.getByRole("button", { name: "Delete das Tor" }).click();
  await expect(other.getByRole("button", { name: /^Undo/ })).toBeVisible();

  let posts = 0;
  await page.route("**/study", (route) => (route.request().method() === "POST" && ++posts > 1 ? route.abort() : route.continue()));
  await rateAll(page, ["Easy"]);
  await expect(page.getByText("Your ratings are saved, but your results didn't load.")).toBeVisible();
  await page.unroute("**/study");
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("button", { name: "See your results" }).click();
  await expect(page.getByRole("main")).toContainText("How your 1 card ended up0Hard0Tricky1Good0Easy");
});

test("a rating that was saved without an answer counts when it's tried again", async ({ page }) => {
  await openDeck(page, [door, gate]);
  await page.getByRole("link", { name: "Study 2 cards" }).click();
  await page.getByRole("button", { name: "Show answer" }).click();
  await page.route("**/study", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort();
  });
  await page.getByRole("button", { name: "Good" }).click();
  await expect(page.getByText("We can't tell if your rating was saved.")).toBeVisible();
  await page.unroute("**/study");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("article")).toHaveText("Hard1 card leftdas Tor");
  await expect(page.getByText("5 XP")).toBeVisible();
  await expect(page.getByRole("img", { name: "1 of 2 cards finished" })).toBeVisible();
  await expect(page.getByText("we skipped it")).toBeHidden();

  // The last rating is saved, but the results don't load.
  let posts = 0;
  await page.route("**/study", (route) => (route.request().method() === "POST" && ++posts > 1 ? route.abort() : route.continue()));
  await page.getByRole("button", { name: "Show answer" }).click();
  await page.getByRole("button", { name: "Easy" }).click();
  await expect(page.getByText("Your ratings are saved, but your results didn't load.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
  await page.unroute("**/study");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "See your results" }).click();
  await expect(page.getByRole("main")).toContainText("How your 2 cards ended up0Hard0Tricky1Good1Easy");
});

test("a session opened on a device in another time zone has the cards of that day", async ({ browser }) => {
  const home = await (await browser.newContext({ timezoneId: "Pacific/Pago_Pago" })).newPage();
  const saved = home.waitForResponse("**/api/auth/update-user");
  await openDeck(home, [door]);
  await saved;
  await home.getByRole("link", { name: "Study 1 card" }).click();
  await home.getByRole("button", { name: "Show answer" }).click();
  await home.getByRole("button", { name: "Hard" }).click();
  await expect(home.getByRole("button", { name: "See your results" })).toBeVisible();

  // 25 hours ahead, so it's always at least the next day there, and the card is due.
  const away = await (await browser.newContext({ timezoneId: "Pacific/Kiritimati", storageState: await home.context().storageState() })).newPage();
  await away.goto(home.url());
  await expect(away.getByRole("article")).toHaveText("Hard1 card leftdie Tür");
});
