import { expect, test, type Page } from "@playwright/test";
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
  await page.getByRole("link", { name: "Back to deck" }).click();
  await page.getByRole("link", { name: "All decks" }).click();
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
  await expect(page.getByRole("heading", { name: "No cards left" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to deck" })).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("region", { name: "Today" })).toContainText("2 of 2words practiced todayFinished for today");
  await expect(page.getByText("1 of 2 words are Good or Easy")).toBeVisible();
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
});

test("a session opened on a device in another time zone has the cards of that day", async ({ browser }) => {
  const home = await (await browser.newContext({ timezoneId: "Pacific/Pago_Pago" })).newPage();
  const saved = home.waitForResponse("**/api/auth/update-user");
  await openDeck(home, [door]);
  await saved;
  await home.getByRole("link", { name: "Study 1 card" }).click();
  await home.getByRole("button", { name: "Show answer" }).click();
  await home.getByRole("button", { name: "Hard" }).click();
  await expect(home.getByRole("heading", { name: "No cards left" })).toBeVisible();

  // 25 hours ahead, so it's always at least the next day there, and the card is due.
  const away = await (await browser.newContext({ timezoneId: "Pacific/Kiritimati", storageState: await home.context().storageState() })).newPage();
  await away.goto(home.url());
  await expect(away.getByRole("article")).toHaveText("Hard1 card leftdie Tür");
});
