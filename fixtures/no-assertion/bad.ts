import { test } from "@playwright/test";

test("opens the page", async ({ page }) => {
  await page.goto("/");
});

test("empty test", () => {});

it("clicks around", async () => {
  await page.click("button");
  await page.fill("#name", "x");
});
