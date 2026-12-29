import { expect, test, type Page } from "@playwright/test";
import { openHome } from "./open-home";

test.use({ timezoneId: "UTC" }); // The zone a new account starts with.

/** Opens the page of a new deck with these new cards. */
async function openDeck(page: Page, cards: { front: string; back: string; example?: string }[]) {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("German");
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
