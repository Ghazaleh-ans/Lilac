import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const password = "lilac-petal";

// The server allows 3 tries in 10 seconds from one address, so each test comes from its own.
test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` }));

async function signUp(page: Page) {
  const email = `${randomUUID()}@example.com`;
  await page.goto("/signup");
  await expect(page.getByRole("radio", { name: "20" })).toBeChecked();
  await page.getByLabel("Name").fill("Lena");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Lena" })).toBeVisible();
  return email;
}

async function logOut(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
}

const loginCookie = async (page: Page) => (await page.context().cookies()).find((c) => c.name.endsWith("session_token"));

test("Home without a login opens Log in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login");
});

test("sign up, log out and log in", async ({ page }) => {
  const email = await signUp(page);
  expect((await loginCookie(page))?.expires).toBe(-1);
  await page.goto("/login");
  await expect(page).toHaveURL("/");
  await logOut(page);
  await page.goto("/");
  await expect(page).toHaveURL("/login");

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();

  await page.getByLabel("Password").fill(password);
  await page.getByLabel("Keep me logged in").check();
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Lena" })).toBeVisible();
  const daysLeft = ((await loginCookie(page))!.expires - Date.now() / 1000) / 86400;
  expect(Math.round(daysLeft)).toBe(365);
});

test("sign-up says what to fix", async ({ page }) => {
  await page.goto("/signup");
  const create = page.getByRole("button", { name: "Create account" });
  await create.click();
  for (const message of ["Enter your name first.", "Enter your email first.", "Choose a password first."]) {
    await expect(page.getByText(message)).toBeVisible();
  }
  await expect(page.getByLabel("Name")).toBeFocused();

  await page.getByLabel("Name").fill("Lena");
  await page.getByLabel("Email").fill("lena@example.com");
  await page.getByLabel("Password").fill("short");
  await create.click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
});

test("without a connection, the form says so and can be sent again", async ({ page, context }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("lena@example.com");
  await page.getByLabel("Password").fill(password);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Check your connection and try again.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Log in" })).toBeEnabled();
});

test("an email can have only one account", async ({ page }) => {
  const email = await signUp(page);
  await logOut(page);
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Max");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("This email already has an account.")).toBeVisible();
});

test.describe("on a device in Tokyo", () => {
  test.use({ timezoneId: "Asia/Tokyo" });
  test("the time zone follows the device", async ({ page }) => {
    const saved = page.waitForResponse((r) => r.url().endsWith("/api/auth/update-user"));
    await signUp(page);
    expect((await saved).status()).toBe(200);
    const session = await page.request.get("/api/auth/get-session");
    expect((await session.json()).user.timeZone).toBe("Asia/Tokyo");
  });
});
