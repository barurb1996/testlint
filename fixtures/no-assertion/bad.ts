import { test } from "@playwright/test";

test("opens the page", async ({ page }) => {
  await page.goto("/");
});

test("empty test", () => {});

it("clicks around", async () => {
  await page.click("button");
  await page.fill("#name", "x");
});

it("checkout is not an assertion", async () => {
  await checkoutPage.open();
});

it("helper without assertion", async () => {
  await warmUp();
});

async function warmUp() {
  await page.goto("/");
}

it("lookalike names are not assertions", async () => {
  await page.goto("/");
  await checkedOut.open();
  await shouldersPage.open();
});
