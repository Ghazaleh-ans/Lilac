import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

// Signs up without the form, which account.spec.ts tests. Each person has their own address, because of the login limit.
async function openHome(page: Page) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  const data = { name: "Lena", email: `${randomUUID()}@example.com`, password: "lilac-petal" };
  expect((await page.request.post("/api/auth/sign-up/email", { data })).status()).toBe(200);
  await page.goto("/");
}

test("create a deck and open it, and nobody else can", async ({ page, browser }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("French verbs");
  await page.getByRole("radio", { name: "Cherry" }).click();
  await page.getByRole("button", { name: "Create deck" }).click();
  await expect(page.getByRole("dialog", { name: "Deck created" })).toContainText("“French verbs” is on your home page.");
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
