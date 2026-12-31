import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

// Signs up without the form, which account.spec.ts tests. Each person has their own address, because of the login limit.
export async function openHome(page: Page, name = "Lena") {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  const data = { name, email: `${randomUUID()}@example.com`, password: "lilac-petal" };
  expect((await page.request.post("/api/auth/sign-up/email", { data })).status()).toBe(200);
  await page.goto("/");
}

export const accountMenu = (page: Page) => page.getByRole("button", { name: "Lena, account menu" });
