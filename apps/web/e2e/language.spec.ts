import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { de } from "../src/texts/de.ts";
import { fa } from "../src/texts/fa.ts";
import { accountMenu, openHome } from "./open-home";

test.use({ timezoneId: "UTC" }); // The zone a new account starts with.

async function choose(page: Page, label: string, language: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: language }).click();
}

const html = (page: Page) => page.locator("html");

test("a language chosen on Log in is in the emails, stays after logging out, is on another device, and replaces the one in the account", async ({ page, browser }) => {
  const ownAddress = () => ({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  await page.context().setExtraHTTPHeaders(ownAddress());
  const email = `${randomUUID()}@example.com`;
  await page.goto("/login");
  await expect(html(page)).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "Log in" }).click();
  await choose(page, "Language", "Deutsch");
  await expect(page.getByRole("heading", { name: "Willkommen zurück" })).toBeVisible();
  await expect(html(page)).toHaveAttribute("lang", "de");
  await expect(page).toHaveTitle("Bei Lilac anmelden");
  await expect(page.getByText("Gib zuerst deine E-Mail-Adresse ein.")).toBeVisible(); // The message that was already there.

  await page.getByRole("link", { name: "Konto erstellen" }).click();
  await page.getByLabel("Name").fill("Lena");
  await page.getByLabel("E-Mail").fill(email);
  await page.getByLabel("Passwort").fill("lilac-petal");
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/"); // The account gets the device's language.
  await page.getByRole("button", { name: "Konto erstellen" }).click();
  await expect(page.getByRole("button", { name: de.home.accountMenu("Lena") })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "E-Mail-Adresse bestätigen" })).toContainText(email);
  await saved;
  await expect(async () => {
    const { messages } = await (await page.request.get(`http://localhost:8025/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    expect(messages[0].Subject).toBe("E-Mail-Adresse für Lilac bestätigen");
  }).toPass({ timeout: 10_000 });

  await page.getByRole("button", { name: de.home.accountMenu("Lena") }).click();
  await page.getByRole("menuitem", { name: "Abmelden" }).click();
  await expect(page.getByRole("heading", { name: "Willkommen zurück" })).toBeVisible();

  const other = await (await browser.newContext({ extraHTTPHeaders: ownAddress() })).newPage();
  await other.goto("/login");
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password").fill("lilac-petal");
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other.getByRole("button", { name: de.home.accountMenu("Lena") })).toBeVisible();
  await expect.poll(async () => (await other.context().cookies()).find((c) => c.name === "language")?.value).toBe("de");
  await other.getByRole("button", { name: de.home.accountMenu("Lena") }).click();
  await other.getByRole("menuitem", { name: "Abmelden" }).click();
  await expect(other.getByRole("heading", { name: "Willkommen zurück" })).toBeVisible();

  // The account has German. Choosing English on Log in replaces it.
  const mark = async () => (await other.context().cookies()).some((c) => c.name === "language-chosen");
  await choose(other, "Sprache", "English");
  await expect(other.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  expect(await mark()).toBe(true);
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password").fill("lilac-petal");
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(accountMenu(other)).toBeVisible();
  await expect.poll(mark).toBe(false); // Saved, so a later choice on another device counts here again.
  await expect(accountMenu(other)).toBeVisible();
  await other.reload();
  await expect(html(other)).toHaveAttribute("lang", "en");

  // The first device still has German from before, but nobody chose it for this login.
  await page.getByLabel("E-Mail").fill(email);
  await page.getByLabel("Passwort").fill("lilac-petal");
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(accountMenu(page)).toBeVisible();
  await expect(html(page)).toHaveAttribute("lang", "en");
});

test("the language changes on Profile, with the days, and decks and cards stay as they are", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "New deck" }).click();
  await page.getByLabel("Deck name").fill("Good cards");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Open deck" }).click();
  await page.getByRole("link", { name: "Add cards" }).click();
  await page.getByLabel("Front").fill("Hard");
  await page.getByLabel("Back").fill("difficult");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added just now")).toBeVisible();

  await page.goto("/profile");
  await page.route("**/profile", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await choose(page, "Language", "Português");
  await expect(page.getByText("That didn't work.")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveText("English");
  await page.unroute("**/profile");

  // A message that's already there changes too, and an older choice that fails late shows no error.
  await page.getByRole("button", { name: "Edit name" }).click();
  await expect(page.getByRole("combobox", { name: "Language" })).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Name saved")).toBeVisible();
  let fail = () => {};
  await page.route("**/profile", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await new Promise<void>((go) => (fail = go));
    await route.abort();
  }, { times: 1 });
  const german = page.waitForRequest((r) => r.method() === "POST");
  await choose(page, "Language", "Deutsch");
  await german;
  await choose(page, "Language", "Português");
  fail();
  await expect(page.getByRole("heading", { name: "Seu progresso" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Idioma" })).toHaveText("Português");
  await expect(page.getByText("Nome salvo")).toBeVisible();
  await expect(page.getByText("Não deu certo.")).toBeHidden();
  await expect(html(page)).toHaveAttribute("lang", "pt-BR");

  await page.getByRole("link", { name: "Início" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1 cartão está pronto para você");
  await expect(page.locator("[aria-current=date]")).toContainText(new Date().toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }));
  await page.getByRole("link", { name: "Good cards 1 cartão, 1 pronto" }).click();
  const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" });
  await expect(page.getByRole("img", { name: /^Hoje 1/ })).toHaveAccessibleName(new RegExp(`^Hoje 1, ${tomorrow} 0`));
  await page.getByRole("link", { name: "Editar baralho" }).click();
  await expect(page.getByRole("button", { name: "Editar Hard" })).toBeVisible();
  await expect(page.getByText("difficult").filter({ visible: true })).toBeVisible();

  await page.getByRole("link", { name: "Adicionar cartões" }).click();
  await page.getByLabel("Frente").fill("Hard");
  await page.getByLabel("Verso").fill("x");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Esta frente já está no baralho.")).toBeVisible(); // Comes from the server.
});

/** Nothing sticks out at the sides, and the page has this direction. */
async function expectPage(page: Page, direction: "ltr" | "rtl") {
  await expect(html(page)).toHaveAttribute("dir", direction);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
}

test("add and study a German and Persian card with Lilac in Persian, and then in English", async ({ page }) => {
  await openHome(page);
  await page.goto("/profile");
  await choose(page, "Language", "فارسی");
  await expect(page.getByRole("heading", { name: fa.profile.progress })).toBeVisible();
  await expect(html(page)).toHaveAttribute("lang", "fa");
  await expectPage(page, "rtl");
  // The next choice is on the left.
  await page.getByRole("radio", { name: "۲۰ کارت" }).press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "۴۰ کارت" })).toBeChecked();
  await expect(page.getByText(fa.profile.goalSaved)).toBeVisible();

  await page.getByRole("link", { name: fa.home.title }).click();
  await expectPage(page, "rtl");
  await page.getByRole("button", { name: fa.deck.new }).click();
  await page.getByLabel(fa.deck.name).fill("German (A1)");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: fa.deck.open }).click();
  await page.getByRole("link", { name: fa.deck.addCards }).click();
  await expectPage(page, "rtl");
  const front = page.getByLabel(fa.front, { exact: true });
  const direction = (of: Locator) => of.evaluate((element) => getComputedStyle(element).direction);
  expect(await direction(front)).toBe("rtl"); // Empty, so as the page.
  await front.fill("Ich gehe.");
  expect(await direction(front)).toBe("ltr");
  await page.getByLabel(fa.back, { exact: true }).fill("می\u200cروم.");
  await page.keyboard.press("Enter");
  await expect(page.getByText(fa.addCards.added)).toBeVisible();
  await front.fill("كتاب"); // With an Arabic letter.
  await page.getByLabel(fa.back, { exact: true }).fill("das Buch");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: fa.addCards.undoCard("كتاب") })).toBeVisible();
  await front.fill("کتاب");
  await page.getByLabel(fa.back, { exact: true }).fill("das Buch");
  await page.keyboard.press("Enter");
  await expect(page.getByText(fa.cardErrors.taken)).toBeVisible();
  const deck = page.url().replace(/\/add$/, "");

  await page.goto(`${deck}/edit`);
  await expectPage(page, "rtl");
  const words = page.getByRole("textbox", { name: fa.editDeck.wordsADay });
  await words.fill("۱۰");
  await words.press("ArrowLeft"); // To the start, and then after the first digit.
  await words.press("ArrowLeft");
  await words.press("ArrowRight");
  await words.press("5");
  await expect(words).toHaveValue("۱۵۰");
  await words.press("Backspace"); // The caret stayed after the digit that was typed.
  await expect(words).toHaveValue("۱۰");
  await words.fill("۴۲");
  await page.getByRole("button", { name: fa.done }).click();
  await expect(page.getByText("۲ کارت، ۴۲ کلمه در روز")).toBeVisible();
  await expectPage(page, "rtl");

  const card = page.getByRole("article");
  await page.getByRole("link", { name: fa.deck.study(2) }).click();
  await expect(card).toHaveText("سخت۲ کارت ماندهIch gehe.");
  await expectPage(page, "rtl");
  await page.getByRole("button", { name: fa.study.show }).click();
  expect(await direction(card.getByText("Ich gehe."))).toBe("ltr");
  expect(await direction(card.getByText("می\u200cروم."))).toBe("rtl");
  await page.getByRole("button", { name: "خوب ۲ روز" }).click();
  await expect(card).toContainText("كتاب");
  await page.getByRole("button", { name: fa.study.show }).click();
  await page.getByRole("button", { name: "سخت ۱ روز" }).click();
  await page.getByRole("button", { name: fa.study.seeResults }).click();
  await expect(page.getByRole("listitem").first()).toContainText("+۱۰ امتیاز، ۱۱۵ امتیاز دیگر تا سطح ۲");
  await expectPage(page, "rtl");

  await page.goto("/profile");
  await choose(page, fa.language, "English");
  await expect(page.getByRole("heading", { name: "Your progress" })).toBeVisible();
  await expectPage(page, "ltr");
  await page.goto(`${deck}/edit`);
  expect(await direction(page.getByText("می\u200cروم.").filter({ visible: true }))).toBe("rtl");
  expect(await direction(page.getByText("Ich gehe.").filter({ visible: true }))).toBe("ltr");
});

test("Persian is on Log in as FA on a phone, and stays after logging out, and its email goes from right to left", async ({ page, isMobile }) => {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  const email = `${randomUUID()}@example.com`;
  await page.goto("/signup");
  await choose(page, "Language", "فارسی");
  await expect(page.getByRole("heading", { name: fa.account.createYourAccount })).toBeVisible();
  await expect(page.getByRole("combobox", { name: fa.language }).getByText(isMobile ? "FA" : "فارسی").filter({ visible: true })).toBeVisible();
  await expectPage(page, "rtl");
  await page.getByLabel(fa.name).fill("Lena");
  await page.getByLabel(fa.email).fill(email);
  await page.getByLabel(fa.password).fill("lilac-petal");
  await page.getByRole("button", { name: fa.account.signup }).click();
  const menu = page.getByRole("button", { name: fa.home.accountMenu("Lena") });
  // The button and the menu are on the left.
  const { x } = (await menu.boundingBox())!;
  expect(x).toBeLessThan(100);
  await menu.click();
  expect((await page.getByRole("menu").boundingBox())!.x).toBeCloseTo(x, 0);
  await page.keyboard.press("Escape");
  await expect(async () => {
    const mailpit = "http://localhost:8025/api/v1";
    const { messages } = await (await page.request.get(`${mailpit}/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    expect(messages[0].Subject).toBe(fa.emails.confirm.subject);
    const { HTML } = await (await page.request.get(`${mailpit}/message/${messages[0].ID}`)).json();
    expect(HTML).toMatch(/^<div dir="rtl">.*<a href="http[^"]+" dir="ltr">/);
  }).toPass({ timeout: 10_000 });
  await menu.click();
  await page.getByRole("menuitem", { name: fa.home.logOut }).click();
  await expect(page.getByRole("heading", { name: fa.account.welcome })).toBeVisible();
  await expectPage(page, "rtl");
});

test.describe("with a browser in Portuguese", () => {
  test.use({ locale: "pt-PT" });
  test("Lilac follows the browser until someone chooses, also on a page that doesn't exist", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: "Crie sua conta" })).toBeVisible();
    await expect(html(page)).toHaveAttribute("lang", "pt-BR");
    await page.goto("/nowhere");
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
    await page.goto("/signup");
    await choose(page, "Idioma", "English");
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await page.reload();
    await expect(html(page)).toHaveAttribute("lang", "en");
  });
});
