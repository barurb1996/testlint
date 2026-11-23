test("silenced next line", async ({ page }) => {
  // testlint-disable-next-line no-hard-sleep -- waiting for third-party widget
  await page.waitForTimeout(1000);
  await page.waitForTimeout(2000); // testlint-disable-line no-hard-sleep
  expect(1 + 1).toBe(2); // testlint-disable-line tautological-assertion
});

// testlint-disable-next-line
test("no assertion but silenced", () => {});

test("other rule not silenced", async ({ page }) => {
  // testlint-disable-next-line brittle-selector
  await page.waitForTimeout(3000);
  expect(page).toBeTruthy();
});
