import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

// Signs up without the form, which account.spec.ts tests. Each person has their own address, because of the login limit.
export async function openHome(page: Page) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  const data = { name: "Lena", email: `${randomUUID()}@example.com`, password: "lilac-petal" };
  expect((await page.request.post("/api/auth/sign-up/email", { data })).status()).toBe(200);
  await page.goto("/");
}
