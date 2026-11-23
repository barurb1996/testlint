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

it("testing-library query throws when missing", () => {
  render(<App />);
  screen.getByText("Hello");
});

it("page object matcher", async () => {
  await channelsPage.toBeVisible();
});

it("sinon assert", () => {
  sinon.assert.calledWith(stub, 1);
});

it("explicit wait is an implicit assertion", async () => {
  await driver.wait(until.titleIs("Home"), 5000);
});

it("playwright waitForURL", async ({ page }) => {
  await page.goto("/");
  await page.waitForURL("**/home");
});

it("cypress existence", () => {
  cy.visit("/");
  cy.get("[data-test=ok]").click();
});

it("same-file helper with assertion", async () => {
  await runSuite();
});

async function runSuite() {
  expect(await compute()).toBe(1);
}

const doTestInput = async () => {
  await assertInput();
};

it("helper through helper", async () => {
  await doTestInput();
});

class Page {
  async open() {
    await verifyOpened();
  }
}
it("this helper", async function () {
  await this.open();
});

it("camelCase inner word", async () => {
  await searchAndValidate("x");
});
