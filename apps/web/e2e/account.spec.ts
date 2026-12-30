import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import pg from "pg";
import { env } from "../playwright.config";
import { isolate } from "../src/texts/languages.ts";

const password = "lilac-petal";

// The server allows 3 tries in 10 seconds from one address, so each test comes from its own.
const ownAddress = () => ({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
test.beforeEach(({ context }) => context.setExtraHTTPHeaders(ownAddress()));

async function signUp(page: Page, email = `${randomUUID()}@example.com`) {
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Lena");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(`Hi, ${isolate("Lena")}`)).toBeVisible();
  return email;
}

async function logOut(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
}

/** The link in the newest email with this subject. Mailpit has to run. */
async function emailedLink(page: Page, email: string, subject: string) {
  let link: string | undefined;
  await expect(async () => {
    const query = encodeURIComponent(`to:"${email}" subject:"${subject}"`);
    const { messages } = await (await page.request.get(`http://localhost:8025/api/v1/search?query=${query}`)).json();
    const { Text } = await (await page.request.get(`http://localhost:8025/api/v1/message/${messages[0].ID}`)).json();
    link = Text.match(/http\S+/)[0];
  }).toPass({ timeout: 10_000 });
  return link!;
}

async function logIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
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
  await expect(page.getByText(`Hi, ${isolate("Lena")}`)).toBeVisible();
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

  // The old login error doesn't hide what's wrong with the reset link.
  await context.setOffline(false);
  await page.getByLabel("Email").fill("lena");
  await page.getByRole("button", { name: "Forgot your password?" }).click();
  await expect(page.getByText("This isn't an email address.")).toBeVisible();
});

test("without the Google keys there are no Google buttons, and Log in explains what went wrong at Google", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Google" })).toBeHidden();
  for (const [error, message] of [
    ["access_denied", "You cancelled the login with Google."],
    ["account_not_linked", "Log in with your password or reset it first."],
    ["state_mismatch", "The login with Google didn't work."],
  ]) {
    await page.goto(`/login?error=${error}`);
    await expect(page.getByText(message)).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Google" })).toBeHidden();
});

test("an email can have only one account", async ({ page }) => {
  const email = await signUp(page);
  await logOut(page);
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Max");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("This email already has an account.")).toContainText("Forgot your password?");
});

test("confirm an email with the link, and the reminder goes away", async ({ page }) => {
  const email = await signUp(page);
  const reminder = page.getByRole("complementary", { name: "Confirm your email" });
  await expect(reminder).toContainText(email);
  await reminder.getByRole("button", { name: "Send the link again" }).click();
  await expect(reminder).toContainText("We sent a new link");

  await page.goto("/api/auth/verify-email?token=broken&callbackURL=/confirm-email");
  await expect(page.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
  await page.getByRole("link", { name: "Open Lilac" }).click();
  await expect(reminder).toBeVisible();

  await page.goto(await emailedLink(page, email, "Confirm your email"));
  await expect(page.getByRole("heading", { name: "Your email is confirmed" })).toBeVisible();
  await page.getByRole("link", { name: "Open Lilac" }).click();
  await expect(page.getByText(`Hi, ${isolate("Lena")}`)).toBeVisible();
  await expect(reminder).toBeHidden();

  // A broken link can belong to another account, so it's never shown as confirmed.
  await page.goto("/api/auth/verify-email?token=broken&callbackURL=/confirm-email");
  await expect(page.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
});

test("set a new password with the link, which logs out the other devices and confirms the email", async ({ page, browser }) => {
  const email = await signUp(page);
  const phone = await (await browser.newContext({ extraHTTPHeaders: ownAddress() })).newPage();
  await phone.goto("/login");
  const forgot = phone.getByRole("button", { name: "Forgot your password?" });
  await forgot.click();
  await expect(phone.getByText("Type your email above")).toBeVisible();
  await phone.getByLabel("Email").fill(`nobody-${email}`);
  await forgot.click();
  const sent = phone.getByText("If this email has an account, a link");
  await expect(sent).toBeVisible();
  await phone.getByLabel("Email").fill(email);
  await forgot.click();
  await expect(sent).toBeVisible();

  const link = await emailedLink(phone, email, "Set a new password");
  await phone.goto(link);
  await phone.getByRole("button", { name: "Save password" }).click();
  await expect(phone.getByText("Choose a password first.")).toBeVisible();
  await phone.getByLabel("New password").fill("new-petal");
  await phone.getByRole("button", { name: "Save password" }).click();
  await expect(phone.getByText("Your new password is saved.")).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL("/login");

  await logIn(phone, email, password);
  await expect(phone.getByText("The email or password is wrong.")).toBeVisible();
  await logIn(phone, email, "new-petal");
  await expect(phone.getByText(`Hi, ${isolate("Lena")}`)).toBeVisible();
  await expect(phone.getByRole("complementary", { name: "Confirm your email" })).toBeHidden();

  await page.goto(link);
  await expect(page.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
  await page.getByRole("link", { name: "Go to Log in" }).click();
  await expect(page.getByRole("button", { name: "Forgot your password?" })).toBeVisible();

  // Someone who is logged in can't open Log in, so the page sends them to Log out.
  await phone.goto(link);
  await expect(phone.getByText("log out first")).toBeVisible();
  await phone.getByRole("link", { name: "Open Lilac" }).click();
  await expect(phone.getByRole("button", { name: "Log out" })).toBeVisible();
});

test("delete the account with the password, and the old login stops working", async ({ page, browser }) => {
  const email = await signUp(page);
  const phone = await (await browser.newContext({ extraHTTPHeaders: ownAddress() })).newPage();
  await phone.goto("/login");
  await logIn(phone, email, password);
  await expect(phone.getByText(`Hi, ${isolate("Lena")}`)).toBeVisible();

  await page.getByRole("link", { name: "Hi, Lena" }).click();
  const open = page.getByRole("button", { name: "Delete account" });
  await open.click();
  const dialog = page.getByRole("alertdialog", { name: "Delete your account?" });
  await expect(dialog).toContainText("You can't undo this.");
  await dialog.getByLabel("Password").fill(password);
  await dialog.getByRole("button", { name: "Keep account" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Lena" })).toBeVisible();

  await open.click();
  const field = dialog.getByLabel("Password");
  const confirm = dialog.getByRole("button", { name: "Delete account" });
  await confirm.click();
  await expect(dialog.getByText("Enter your password first.")).toBeVisible();
  await field.fill("wrong-password");
  await confirm.click();
  await expect(dialog.getByText("This password is wrong.")).toBeVisible();
  await field.fill(password);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/login");

  await phone.reload();
  await expect(phone).toHaveURL("/login");
  await logIn(page, email, password);
  await expect(page.getByText("The email or password is wrong.")).toBeVisible();
  expect(await signUp(page, email)).toBe(email);
  await expect(page.getByText("Make your first deck")).toBeVisible();
});

test("without a password, the link in the email deletes the account", async ({ page }) => {
  const email = await signUp(page);
  // Like someone who only uses Google, which the tests can't reach.
  const client = new pg.Client({ connectionString: env.DATABASE_URL });
  await client.connect();
  await client.query(`UPDATE account SET provider_id = 'google', password = NULL WHERE user_id = (SELECT id FROM "user" WHERE email = $1)`, [email]);
  await client.end();

  await page.goto("/profile?delete=broken");
  const dialog = page.getByRole("alertdialog", { name: "Delete your account?" });
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(dialog.getByText("This link doesn't work anymore")).toBeVisible();
  await dialog.getByRole("button", { name: "Email me the link" }).click();
  await expect(page.getByText("A link to delete your account should arrive soon.")).toBeVisible();

  await page.goto(await emailedLink(page, email, "Delete your Lilac account"));
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL("/login");
  await signUp(page, email);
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
