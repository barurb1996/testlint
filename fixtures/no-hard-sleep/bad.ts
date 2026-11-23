test("sleeps", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(2000);
  await sleep(500);
  await new Promise((r) => setTimeout(r, 1000));
  expect(1 + 1).toBe(2);
});
