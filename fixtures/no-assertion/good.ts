import { test, expect } from "@playwright/test";
import assert from "node:assert";

test("has title", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Home/);
});

it("asserts with node assert", () => {
  assert.strictEqual(add(1, 2), 3);
});

it("uses a helper", async () => {
  await verifyLoggedIn();
});

it("chai should", () => {
  result.should.equal(3);
});

test("supertest style", async () => {
  await request(app).get("/").expect(200);
});

test.skip("not run yet", async () => {
  await page.goto("/");
});

test("conditional skip", async ({ browserName }) => {
  test.skip(browserName === "webkit", "flaky on webkit");
  await page.goto("/");
});
