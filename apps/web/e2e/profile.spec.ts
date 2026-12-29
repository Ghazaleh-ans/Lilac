import { expect, test } from "@playwright/test";
import { openHome } from "./open-home";

test.use({ timezoneId: "UTC" }); // The zone a new account starts with.

test("the profile has the numbers of Home and the deck, and changes the name and the goal", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("German");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Add cards" }).click();
  await page.getByRole("tab", { name: "CSV file" }).click();
  const csv = Array.from({ length: 24 }, (_, i) => `Wort ${i + 1},word`).join("\n");
  await page.getByLabel("Choose a CSV file").setInputFiles({ name: "words.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.getByRole("button", { name: /^Import 24/ }).click();
  await page.getByRole("link", { name: "Study them now" }).click();
  for (const rating of ["Good", "Hard"]) {
    await page.getByRole("button", { name: "Show answer" }).click();
    await page.getByRole("button", { name: rating }).click();
  }
  await expect(page.getByRole("article")).toContainText("Wort 3");
  await page.getByRole("link", { name: "Leave session" }).click();
  await expect(page.getByText("1 of 24 words are Good or Easy")).toBeVisible();
  await page.getByRole("link", { name: "All decks" }).click();
  await expect(page.getByText("2 of 20")).toBeVisible();

  await page.getByRole("link", { name: "Hi, Lena" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lena" })).toBeVisible();
  await expect(page.getByText("@example.com").last()).toBeVisible();
  await expect(page.getByRole("region", { name: "Level" })).toContainText("Level 1115 XP to level 2");
  await expect(page.getByRole("region", { name: "Streak, lucky flowers and words" })).toContainText(/1 dayin a row.*0 lucky flowersfound so far1 of 24 wordsare Good or Easy/);

  await page.getByRole("button", { name: "Edit name" }).click();
  const name = page.getByRole("textbox", { name: "Name" });
  await expect(name).toBeFocused();
  await name.fill("  ");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Enter a name first.")).toBeVisible();
  await name.fill("Lena Maria");
  await page.route("**/profile", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await page.keyboard.press("Enter");
  await expect(page.getByText("That didn't work. Check your connection and try again.")).toBeVisible();
  await page.getByRole("radio", { name: "40" }).click();
  await expect(page.getByRole("alert").getByText("That didn't work.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "20" })).toBeChecked();
  await page.unroute("**/profile");

  // Slow saves, each one waiting for release().
  const waiting: (() => void)[] = [];
  await page.route("**/profile", async (route) => {
    if (route.request().method() === "POST") await new Promise<void>((go) => waiting.push(go));
    await route.continue();
  });
  const release = async () => {
    await expect.poll(() => waiting.length).toBe(1);
    waiting.pop()!();
  };
  await page.getByRole("button", { name: "Save" }).click();
  await expect(name).not.toBeEditable();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await name.press("Escape");
  await expect(name).toHaveValue("Lena Maria");
  await release();
  await expect(page.getByText("Name saved")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Lena Maria" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit name" })).toBeFocused();

  await page.getByRole("radio", { name: "40" }).click();
  await page.getByRole("radio", { name: "10" }).click();
  await release();
  await expect.poll(() => waiting.length).toBe(1); // The first choice is saved, and the second isn't yet.
  await expect(page.getByRole("radio", { name: "10" })).toBeChecked();
  await expect(page.getByText("Daily goal saved.")).toBeHidden();
  await release();
  await expect(page.getByText("Daily goal saved.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "10" })).toBeChecked();
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("link", { name: "Hi, Lena Maria" })).toBeVisible();
  await expect(page.getByText("2 of 10")).toBeVisible();
  await page.reload();
  await expect(page.getByText("2 of 10")).toBeVisible();
});
