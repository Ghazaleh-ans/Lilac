import { randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";

test.use({
  baseURL: "http://localhost:3101", // The app with Google keys.
  // Its own address, because the server allows 3 tries in 10 seconds from each one.
  extraHTTPHeaders: { "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` },
});

test("a double click on the Google button asks once, and the button works again after Back and after cancelling", async ({ page }) => {
  let asked = 0;
  await page.route("**/api/auth/sign-in/social", async (route) => {
    asked++;
    await new Promise((done) => setTimeout(done, 300)); // Slow enough for the second click to come first.
    await route.continue();
  });
  // Stands in for Google's page, so nothing reaches Google.
  await page.route("https://accounts.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<h1>Google</h1>" }));
  const google = page.getByRole("heading", { name: "Google" });

  await page.goto("/signup");
  await page.getByRole("button", { name: "Sign up with Google" }).dblclick();
  await expect(google).toBeVisible();
  expect(asked).toBe(1);

  await page.goBack();
  await page.getByRole("button", { name: "Sign up with Google" }).click();
  await expect(google).toBeVisible();
  expect(asked).toBe(2);

  // What Google does when the person cancels.
  const sent = new URL(page.url()).searchParams;
  await page.goto(`${sent.get("redirect_uri")}?error=access_denied&state=${sent.get("state")}`);
  await expect(page.getByText("You cancelled the login with Google.")).toBeVisible();
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(google).toBeVisible();
});
