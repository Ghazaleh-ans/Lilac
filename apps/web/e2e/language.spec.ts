import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { openHome } from "./open-home";

test.use({ timezoneId: "UTC" }); // The zone a new account starts with.

async function choose(page: Page, label: string, language: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: language }).click();
}

const html = (page: Page) => page.locator("html");

test("a language chosen before signing up is in the emails, stays after logging out, and is on another device", async ({ page, browser }) => {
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
  await expect(page.getByText("Hi, Lena")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "E-Mail-Adresse bestätigen" })).toContainText(email);
  await saved;
  await expect(async () => {
    const { messages } = await (await page.request.get(`http://localhost:8025/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    expect(messages[0].Subject).toBe("E-Mail-Adresse für Lilac bestätigen");
  }).toPass({ timeout: 10_000 });

  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page.getByRole("heading", { name: "Willkommen zurück" })).toBeVisible();

  const other = await (await browser.newContext({ extraHTTPHeaders: ownAddress() })).newPage();
  await other.goto("/login");
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password").fill("lilac-petal");
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other.getByText("Hi, Lena")).toBeVisible();
  await expect.poll(async () => (await other.context().cookies()).find((c) => c.name === "language")?.value).toBe("de");
  await other.getByRole("button", { name: "Abmelden" }).click();
  await expect(other.getByRole("heading", { name: "Willkommen zurück" })).toBeVisible();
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
  await expect(page.getByRole("combobox", { name: "Language" })).toContainText("English");
  await page.unroute("**/profile");

  // A message that's already there changes too, and an older choice that fails late shows no error.
  await page.getByRole("button", { name: "Edit name" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Enter a name first.")).toBeVisible();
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
  await expect(page.getByRole("combobox", { name: "Idioma" })).toContainText("Português");
  await expect(page.getByText("Digite um nome primeiro.")).toBeVisible();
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
  await page.getByLabel("Nome do baralho").fill("");
  await page.getByRole("button", { name: "Pronto" }).click();
  await expect(page.getByText("Dê um nome ao seu baralho primeiro.")).toBeVisible();
  await choose(page, "Idioma", "Deutsch");
  await expect(page.getByRole("heading", { name: "Stapel bearbeiten" })).toBeVisible();
  await expect(page.getByText("Dê um nome ao seu baralho primeiro.")).toBeHidden(); // It doesn't stay in the old language.
  await expect(page.getByLabel("Name des Stapels")).toHaveValue(""); // What was typed stays.
  await choose(page, "Sprache", "Português");

  await page.getByRole("link", { name: "Adicionar cartões" }).click();
  await page.getByLabel("Frente").fill("Hard");
  await page.getByLabel("Verso").fill("x");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Esta frente já está no baralho.")).toBeVisible(); // Comes from the server.

  // In the middle of a session, the card and its answer stay.
  await page.getByRole("link", { name: "Voltar para o baralho" }).click();
  await page.getByRole("link", { name: "Estudar 1 cartão" }).click();
  await page.getByRole("button", { name: "Mostrar resposta" }).click();
  await choose(page, "Idioma", "English");
  await expect(page.getByRole("article")).toContainText("difficult");
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.getByRole("button", { name: "See your results" })).toBeVisible(); // Each page has its own list.
  await choose(page, "Language", "Deutsch");
  await page.getByRole("button", { name: "Dein Ergebnis ansehen" }).click();
  await choose(page, "Sprache", "English");
  await expect(page.getByRole("heading", { name: "How your 1 card ended up" })).toBeVisible();
  await page.getByRole("link", { name: "Back to decks" }).click();
  await expect(page.getByRole("heading", { name: "Your decks" })).toBeVisible();
  await choose(page, "Language", "Deutsch");
  await expect(page.getByRole("heading", { name: "Deine Stapel" })).toBeVisible();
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
